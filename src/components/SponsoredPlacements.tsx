import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Megaphone,
  MessageSquare,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AdCampaign, PromoVideo } from '../types';
import { isSafeExternalUrl, LaunchPromoItem } from '../utils/adScheduler';
import { getLocalVideoUrl } from '../utils/mediaStorage';

export interface TrackAdEventFn {
  (
    campaign: AdCampaign,
    type: 'impression' | 'view' | 'complete' | 'click' | 'conversion',
    placement: string,
    watchSec?: number
  ): void;
}

export interface TrackPromoVideoEventFn {
  (
    video: PromoVideo,
    type: 'impression' | 'view' | 'complete' | 'click',
    watchSec?: number
  ): void;
}

/* --------------------- 1. FULL-SCREEN ORDERED LAUNCH / PROMO PLAYER --------------------- */
/**
 * Full-screen ordered promotion & advertising queue.
 * Plays scheduled ads and promo videos/photos in the exact order configured by admin/agents.
 * Only rendered by App when NO song is playing AND NO download is active (or during manual admin preview).
 */
export const LaunchAdOverlay: React.FC<{
  queue: LaunchPromoItem[];
  onTrackEvent: TrackAdEventFn;
  onTrackPromoVideoEvent?: TrackPromoVideoEventFn;
  onContactAdmin?: () => void;
  onClose: () => void;
  isPreview?: boolean;
}> = ({
  queue,
  onTrackEvent,
  onTrackPromoVideoEvent,
  onContactAdmin,
  onClose,
  isPreview = false,
}) => {
  const [index, setIndex] = useState(0);
  const [countdown, setCountdown] = useState(queue[0]?.skipAfterSec ?? 5);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);
  const [muted, setMuted] = useState(true);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const startMsRef = useRef<number>(Date.now());
  const trackedKeyRef = useRef<string | null>(null);

  const item = queue[index] || queue[0];
  const total = queue.length;
  const hasMultiple = total > 1;

  // Resolve video URL (local IndexedDB or remote MP4/WebM)
  useEffect(() => {
    if (!item) return;
    let active = true;
    setVideoSrc(null);
    setVideoProgress(0);
    setElapsedSec(0);
    setCountdown(isPreview ? 0 : item.skipAfterSec);
    startMsRef.current = Date.now();

    if (item.videoLocalKey) {
      getLocalVideoUrl(item.videoLocalKey).then((url) => {
        if (active) setVideoSrc(url || item.videoUrl || null);
      });
    } else if (item.videoUrl && isSafeExternalUrl(item.videoUrl)) {
      setVideoSrc(item.videoUrl);
    }

    return () => {
      active = false;
    };
  }, [item, isPreview]);

  // Track impression + view once per item shown (skip during admin preview)
  useEffect(() => {
    if (!item || isPreview) return;
    const key = `${item.kind}:${item.id}:${index}`;
    if (trackedKeyRef.current === key) return;
    trackedKeyRef.current = key;
    if (item.kind === 'campaign' && item.campaign) {
      const placement =
        item.campaign.format === 'app_launch_video'
          ? 'app_launch_video'
          : 'fullscreen_interstitial';
      onTrackEvent(item.campaign, 'impression', placement);
      onTrackEvent(item.campaign, 'view', placement);
    } else if (item.kind === 'promo_video' && item.promoVideo && onTrackPromoVideoEvent) {
      onTrackPromoVideoEvent(item.promoVideo, 'impression');
      onTrackPromoVideoEvent(item.promoVideo, 'view');
    }
  }, [item, index, isPreview, onTrackEvent, onTrackPromoVideoEvent]);

  const emitComplete = (completed: boolean) => {
    if (!item || isPreview) return;
    const watchSec = Math.min(600, Math.round((Date.now() - startMsRef.current) / 1000));
    if (!completed && watchSec < 3) return;
    if (item.kind === 'campaign' && item.campaign) {
      const placement =
        item.campaign.format === 'app_launch_video'
          ? 'app_launch_video'
          : 'fullscreen_interstitial';
      onTrackEvent(item.campaign, 'complete', placement, watchSec);
    } else if (item.kind === 'promo_video' && item.promoVideo && onTrackPromoVideoEvent) {
      onTrackPromoVideoEvent(item.promoVideo, 'complete', watchSec);
    }
  };

  const goNext = (completed: boolean) => {
    emitComplete(completed);
    if (index < total - 1) {
      setIndex((i) => i + 1);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (index > 0) {
      setIndex((i) => i - 1);
    }
  };

  // Skip countdown & photo auto-advance timer
  useEffect(() => {
    if (!item) return;
    const timer = window.setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
      setElapsedSec((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [item, index]);

  // Auto-advance photo items when displayDurationSec elapses
  useEffect(() => {
    if (!item || videoSrc) return;
    if (elapsedSec >= item.displayDurationSec) {
      goNext(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsedSec, videoSrc, item]);

  if (!item) return null;

  const isVideo = Boolean(videoSrc);
  const progressPct = isVideo
    ? videoProgress
    : Math.min(100, (elapsedSec / Math.max(1, item.displayDurationSec)) * 100);
  const hasSafeLink = isSafeExternalUrl(item.targetUrl);

  const handleCta = () => {
    const watchSec = Math.min(600, Math.round((Date.now() - startMsRef.current) / 1000));
    if (!isPreview) {
      if (item.kind === 'campaign' && item.campaign) {
        const placement =
          item.campaign.format === 'app_launch_video'
            ? 'app_launch_video'
            : 'fullscreen_interstitial';
        onTrackEvent(item.campaign, 'click', placement, watchSec);
        if (hasSafeLink) {
          onTrackEvent(item.campaign, 'conversion', placement, watchSec);
        }
      } else if (item.kind === 'promo_video' && item.promoVideo && onTrackPromoVideoEvent) {
        onTrackPromoVideoEvent(item.promoVideo, 'click', watchSec);
      }
    }
    if (hasSafeLink && item.targetUrl) {
      const a = document.createElement('a');
      a.href = item.targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] bg-[#05030A] flex flex-col justify-between overflow-hidden select-none">
      {/* Full-screen media background */}
      <div className="absolute inset-0 flex items-center justify-center bg-black">
        {videoSrc ? (
          <video
            key={videoSrc}
            src={videoSrc}
            autoPlay
            muted={muted}
            playsInline
            poster={item.posterDataUrl || item.imageDataUrl}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration && isFinite(v.duration)) {
                setVideoProgress(Math.min(100, (v.currentTime / v.duration) * 100));
              }
            }}
            onEnded={() => goNext(true)}
            className="w-full h-full object-contain bg-black"
          />
        ) : item.imageDataUrl ? (
          <img
            src={item.imageDataUrl}
            alt={item.title}
            className="w-full h-full object-contain sm:object-cover bg-black"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#2B1055] via-[#130A2B] to-[#05030A] p-8 text-center">
            <Play className="w-16 h-16 text-[#FFB800] mb-4" />
            <p className="text-2xl sm:text-4xl font-display font-extrabold text-white max-w-2xl">
              {item.title}
            </p>
          </div>
        )}
        {/* Subtle top/bottom gradients for legible controls */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/85 via-black/40 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/95 via-black/60 to-transparent" />
      </div>

      {/* Story-like ordered progress bars */}
      <div className="relative z-10 px-4 pt-3 flex items-center gap-1.5">
        {queue.map((q, idx) => {
          const width = idx < index ? 100 : idx === index ? progressPct : 0;
          return (
            <div key={`${q.kind}:${q.id}`} className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#8B2DF5] via-[#FF007A] to-[#FFB800] transition-[width] duration-300"
                style={{ width: `${width}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* Top header bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 pt-3 pb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-[#FFB800]/45 text-xs font-bold text-[#FFB800] max-w-[70vw]">
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isPreview ? 'Aperçu plein écran · ' : item.kind === 'promo_video' ? 'Promotion · ' : 'Publicité · '}
              {item.sponsorName}
            </span>
          </div>
          {hasMultiple && (
            <span className="px-2.5 py-1 rounded-full bg-black/60 border border-white/20 text-[11px] font-mono font-bold text-white">
              {index + 1} / {total}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isVideo && (
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Activer le son' : 'Couper le son'}
              className="w-9 h-9 rounded-full bg-black/65 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer hover:bg-black/85"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            disabled={countdown > 0}
            onClick={() => goNext(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-black/75 backdrop-blur-md border border-white/25 text-white text-xs font-bold cursor-pointer hover:bg-white/15 disabled:opacity-65"
          >
            <span>
              {countdown > 0
                ? `Passer (${countdown}s)`
                : index < total - 1
                  ? 'Suivant'
                  : 'Entrer dans Sonora'}
            </span>
            {index < total - 1 ? <ChevronRight className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
          </button>
          {hasMultiple && countdown === 0 && (
            <button
              type="button"
              onClick={() => {
                emitComplete(false);
                onClose();
              }}
              aria-label="Tout fermer"
              className="w-9 h-9 rounded-full bg-black/65 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer hover:bg-white/15"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Left / Right manual navigation arrows */}
      {hasMultiple && (
        <>
          {index > 0 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Promotion précédente"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer hover:bg-black/85"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {index < total - 1 && (
            <button
              type="button"
              onClick={() => goNext(false)}
              aria-label="Promotion suivante"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer hover:bg-black/85"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </>
      )}

      {/* Bottom overlay content + CTAs */}
      <div className="relative z-10 px-5 sm:px-8 pb-6 pt-4 mt-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4 max-w-6xl w-full mx-auto">
        <div className="min-w-0 space-y-1.5 max-w-2xl">
          <h2 className="text-xl sm:text-3xl font-display font-extrabold text-white drop-shadow">
            {item.title}
          </h2>
          {item.description && (
            <p className="text-xs sm:text-sm text-purple-100/90 line-clamp-2 drop-shadow">
              {item.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onContactAdmin && !isPreview && (
            <button
              type="button"
              onClick={() => {
                emitComplete(false);
                onClose();
                onContactAdmin();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-bold hover:bg-white/25 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#1DB954]" />
              <span>Contacter l’admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCta}
            className="btn-sunset px-6 py-2.5 text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{item.ctaLabel || (hasSafeLink ? 'Découvrir' : 'Continuer')}</span>
            {hasSafeLink && <ExternalLink className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};

/* --------------------- 2. SPONSORED BANNER / CARD SLOT --------------------- */
export const SponsoredBannerSlot: React.FC<{
  campaign: AdCampaign;
  placement: string;
  onTrackEvent: TrackAdEventFn;
  onOpenEntity?: (campaign: AdCampaign) => void;
}> = ({ campaign, placement, onTrackEvent, onOpenEntity }) => {
  const seenRef = useRef<string | null>(null);

  useEffect(() => {
    if (seenRef.current !== `${campaign.id}:${placement}`) {
      seenRef.current = `${campaign.id}:${placement}`;
      onTrackEvent(campaign, 'impression', placement);
    }
  }, [campaign, placement, onTrackEvent]);

  const handleClick = () => {
    onTrackEvent(campaign, 'click', placement);
    if (onOpenEntity && (campaign.format === 'sponsored_artist' || campaign.format === 'sponsored_album')) {
      onOpenEntity(campaign);
      return;
    }
    if (isSafeExternalUrl(campaign.targetUrl) && campaign.targetUrl) {
      const a = document.createElement('a');
      a.href = campaign.targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
  };

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
      className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#211342] via-[#17102E] to-[#130E24] border border-[#FFB800]/35 hover:border-[#FFB800]/70 p-4 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors cursor-pointer"
    >
      {campaign.mediaDataUrl ? (
        <img
          src={campaign.mediaDataUrl}
          alt={campaign.title}
          className="w-full sm:w-28 h-24 rounded-xl object-cover border border-[#3B266D] shrink-0"
        />
      ) : (
        <div className="w-16 h-16 rounded-2xl bg-[#FFB800]/15 border border-[#FFB800]/30 flex items-center justify-center shrink-0">
          <Megaphone className="w-7 h-7 text-[#FFB800]" />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FFB800]">
          <Megaphone className="w-3.5 h-3.5" />
          <span>Sponsorisé · {campaign.advertiserName}</span>
        </div>
        <h3 className="text-base font-display font-extrabold text-white truncate">
          {campaign.title}
        </h3>
        {campaign.description && (
          <p className="text-xs text-purple-100/75 line-clamp-2">{campaign.description}</p>
        )}
      </div>
      <span className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#FFB800] text-[#090612] font-bold text-xs shrink-0 self-start sm:self-center">
        {campaign.ctaLabel || 'Découvrir'}
        <ExternalLink className="w-3.5 h-3.5" />
      </span>
    </div>
  );
};
