import React, { useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Flag,
  Heart,
  Megaphone,
  Pause,
  Play,
  Plus,
  Search,
  Trophy,
  Video,
  Zap,
} from 'lucide-react';
import {
  AdCampaign,
  AdminPublication,
  ArtistProfile,
  HeroBannerConfig,
  LiveShow,
  MusicCatalog,
  MusicStyle,
  Playlist,
  PromoProductItem,
  PromoVideo,
  SponsorAd,
  Track,
} from '../types';
import { ASSETS } from '../data/seedData';
import { formatDuration } from '../utils/audioEngine';
import { getLocalVideoUrl } from '../utils/mediaStorage';
import { isSafeExternalUrl } from '../utils/adScheduler';
import { getTodayKey, rotateListBySeed } from '../utils/dailyRotation';
import { CoverArt } from './CoverArt';
import { SponsoredBannerSlot } from './SponsoredPlacements';

interface HomeViewProps {
  tracks: Track[];
  playlists: Playlist[];
  catalogs: MusicCatalog[];
  sponsors: SponsorAd[];
  promoVideos: PromoVideo[];
  musicStyles: MusicStyle[];
  artists: ArtistProfile[];
  heroBanner: HeroBannerConfig | null;
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: string[];
  downloadedTrackIds: string[];
  followedArtistIds: string[];
  onPlayTrack: (track: Track, list?: Track[]) => void;
  onOpenPlaylist: (playlistId: string) => void;
  onOpenArtistProfile: (artist: ArtistProfile) => void;
  onToggleLike: (trackId: string) => void;
  onToggleDownload: (track: Track) => void;
  onToggleFollow: (artistId: string) => void;
  onAddToPlaylist: (trackId: string) => void;
  onReportTrack: (track: Track) => void;
  onOpenCharts: () => void;
  onOpenSearch: () => void;
  onOpenPublish: () => void;
  homeAdCampaigns?: AdCampaign[];
  onTrackAdEvent?: (
    campaign: AdCampaign,
    type: 'impression' | 'view' | 'complete' | 'click' | 'conversion',
    placement: string,
    watchSec?: number
  ) => void;
  onTrackPromoVideoEvent?: (
    video: PromoVideo,
    type: 'impression' | 'view' | 'complete' | 'click',
    watchSec?: number
  ) => void;
  onOpenAlbum?: (albumName: string) => void;
  officialPublications?: AdminPublication[];
  liveShows?: LiveShow[];
  onOpenLive?: () => void;
  onOpenMessages?: () => void;
  promoProducts?: PromoProductItem[];
}

export const HomeView: React.FC<HomeViewProps> = ({
  tracks,
  playlists,
  catalogs,
  sponsors,
  promoVideos,
  musicStyles,
  artists,
  heroBanner,
  currentTrack,
  isPlaying,
  likedTrackIds,
  downloadedTrackIds,
  followedArtistIds,
  onPlayTrack,
  onOpenPlaylist,
  onOpenArtistProfile,
  onToggleLike,
  onToggleDownload,
  onAddToPlaylist,
  onReportTrack,
  onOpenCharts,
  onOpenSearch,
  homeAdCampaigns = [],
  onTrackAdEvent,
  onTrackPromoVideoEvent,
  onOpenAlbum,
  officialPublications = [],
  liveShows = [],
  promoProducts = [],
  onOpenLive,
  onOpenMessages,
}) => {
  const [playingVideoUrl, setPlayingVideoUrl] = useState<string | null>(null);
  const todayKey = getTodayKey();
  // Daily automatic rotation: songs & featured imagery refresh every new calendar day
  const dailyRotatedTracks = rotateListBySeed(tracks, `home:${todayKey}`);
  const forYou = dailyRotatedTracks.slice(0, 6);
  const dailyHeroTrack = dailyRotatedTracks.find((t) => t.coverPreview || t.coverUrl) || dailyRotatedTracks[0] || null;
  const activeCatalogs = [...catalogs]
    .filter((c) => c.isActive)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  const activeSponsors = rotateListBySeed(sponsors.filter((s) => s.isActive), `sp:${todayKey}`);
  const photoAds = [
    ...homeAdCampaigns
      .filter((c) => c.mediaType === 'image' && c.mediaDataUrl)
      .map((c) => ({
        id: `camp_${c.id}`,
        title: c.title,
        subtitle: c.advertiserName,
        image: c.mediaDataUrl!,
        cta: c.ctaLabel || 'Découvrir',
        url: c.targetUrl,
        onClick: () => onTrackAdEvent?.(c, 'click', 'home_photo_gallery'),
      })),
    ...promoVideos
      .filter((v) => v.isActive && v.mediaType === 'image' && v.imageDataUrl)
      .map((v) => ({
        id: `pimg_${v.id}`,
        title: v.title,
        subtitle: v.sponsorName || 'Affiche officielle',
        image: v.imageDataUrl!,
        cta: v.ctaLabel || 'Voir',
        url: v.targetUrl,
        onClick: () => onTrackPromoVideoEvent?.(v, 'click'),
      })),
    ...activeSponsors
      .filter((s) => s.imageDataUrl)
      .map((s) => ({
        id: `sp_${s.id}`,
        title: s.title,
        subtitle: s.sponsorName,
        image: s.imageDataUrl!,
        cta: s.ctaLabel || 'Découvrir',
        url: s.targetUrl,
        onClick: undefined,
      })),
  ];
  const activeVideos = [...promoVideos]
    .filter((v) => v.isActive && v.mediaType !== 'image')
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
  const featuredLive =
    liveShows.find((s) => s.status === 'LIVE') ||
    liveShows.find((s) => s.status === 'UPCOMING' || s.status === 'PREPARING') ||
    null;
  const upcomingStyles = musicStyles.filter((s) => s.isActive && s.isUpcoming);
  const trending = rotateListBySeed(
    [...tracks].sort((a, b) => b.playsCount - a.playsCount).slice(0, 12),
    `trend:${todayKey}`
  ).slice(0, 8);

  return (
    <div className="space-y-8 pb-12">
      {/* Reference-style Search Shortcut Bar */}
      <button
        onClick={onOpenSearch}
        className="w-full max-w-2xl flex items-center gap-3.5 px-5 py-4 min-h-[54px] rounded-full bg-[#17112B] hover:bg-[#1F1739] border-2 border-[#3A2B6B] hover:border-[#8B2DF5] text-sm font-bold text-purple-100/80 shadow-[0_10px_28px_rgba(0,0,0,0.4)] transition-all cursor-pointer text-left"
      >
        <Search className="w-5 h-5 text-[#1DB954] shrink-0" />
        <span className="truncate flex-1">Rechercher une chanson, un artiste, un album...</span>
      </button>

      {/* Cosmic Hero Banner matching reference */}
      <section className="relative rounded-3xl overflow-hidden border-2 border-[#433080] min-h-[260px] md:min-h-[320px] flex items-center shadow-[0_24px_60px_rgba(139,45,245,0.28)]">
        {heroBanner?.bannerDataUrl ? (
          <img
            src={heroBanner.bannerDataUrl}
            alt={heroBanner.headline || 'Bannière Sonora'}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <>
            <img
              src={dailyHeroTrack?.coverPreview || dailyHeroTrack?.coverUrl || ASSETS.heroArtist}
              alt={dailyHeroTrack?.title || 'Découvrez les meilleurs sons du moment'}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#2E0F66] via-[#4C1D95]/82 to-[#8B2DF5]/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090612]/75 via-transparent to-transparent" />
          </>
        )}

        <div
          className={`relative z-10 p-6 md:p-10 max-w-2xl space-y-5 ${
            heroBanner?.bannerDataUrl ? 'sr-only' : ''
          }`}
        >
          <p className="text-xs md:text-sm font-extrabold text-emerald-300 tracking-wider uppercase">
            {heroBanner?.kicker || 'Sonora · Stream. Découvre. Profite.'}
          </p>
          <h1 className="text-3xl md:text-5xl font-display font-black tracking-tight text-white leading-[1.04] drop-shadow">
            {heroBanner?.headline || 'Découvrez les meilleurs sons du moment'}
          </h1>
          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <button
              onClick={() => tracks[0] && onPlayTrack(tracks[0], tracks)}
              className="btn-spotify-xl"
            >
              Écouter maintenant
              <Play className="w-5 h-5 fill-black" />
            </button>
            <button
              onClick={onOpenCharts}
              className="inline-flex items-center gap-2.5 min-h-[54px] px-7 py-3.5 rounded-full bg-[#130E24]/85 hover:bg-[#221942] border-2 border-white/35 hover:border-[#FFB800] text-white font-black text-base transition-all cursor-pointer backdrop-blur-md whitespace-nowrap shrink-0 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            >
              <Trophy className="w-5 h-5 text-[#FFB800]" />
              Classements IA
            </button>
          </div>
        </div>

        {heroBanner?.bannerDataUrl && (
          <div className="relative z-10 p-6 w-full flex justify-end self-end">
            <button
              onClick={onOpenCharts}
              className="btn-spotify-xl"
            >
              <Play className="w-5 h-5 fill-black" />
              {heroBanner.ctaLabel || 'Écouter'}
            </button>
          </div>
        )}
      </section>

      {/* Public Sonora Live highlight (only if a show is scheduled or genuinely LIVE) */}
      {featuredLive && onOpenLive && (
        <section className="sonora-panel-framed p-5 bg-gradient-to-r from-[#1A0E33] via-[#130E24] to-[#0E2419] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <span
              className={`inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full ${
                featuredLive.status === 'LIVE'
                  ? 'bg-rose-500/20 border border-rose-400/60 text-rose-200'
                  : 'bg-[#1DB954]/15 border border-[#1DB954]/50 text-[#86efac]'
              }`}
            >
              {featuredLive.status === 'LIVE' ? '● EN DIRECT — SONORA LIVE' : 'SONORA LIVE · PROCHAINE ÉMISSION'}
            </span>
            <h3 className="text-lg font-black text-white truncate">{featuredLive.title}</h3>
            <p className="text-xs text-purple-200/75 truncate">
              {featuredLive.theme || featuredLive.description}
            </p>
          </div>
          <button onClick={onOpenLive} className="btn-spotify !min-h-[46px] !px-6 shrink-0">
            <Play className="w-4 h-4 fill-black" />
            {featuredLive.status === 'LIVE' ? 'Rejoindre le direct' : 'Voir le programme'}
          </button>
        </section>
      )}

      {/* Catalogue Produits & Promotions (administré en direct par Sonora) */}
      {promoProducts.filter((p) => p.isActive).length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-white">Produits & Promotions</h2>
            <span className="text-[11px] font-semibold text-amber-300">Sélection officielle</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {promoProducts
              .filter((p) => p.isActive)
              .slice(0, 6)
              .map((item) => (
                <div
                  key={item.id}
                  className="sonora-panel-framed overflow-hidden flex flex-col bg-[#140E26]/90"
                >
                  {item.imageDataUrl && (
                    <img
                      src={item.imageDataUrl}
                      alt={item.title}
                      className="w-full h-40 object-cover"
                    />
                  )}
                  <div className="p-4 flex-1 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-white truncate">{item.title}</span>
                      {item.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-purple-200/70">
                      {item.category} · <span className="text-emerald-300 font-bold">{item.priceLabel}</span>
                    </div>
                    {item.description && (
                      <p className="text-xs text-white/70 line-clamp-2">{item.description}</p>
                    )}
                    {item.targetUrl ? (
                      <a
                        href={item.targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-auto pt-2 inline-flex items-center justify-center px-4 py-2 rounded-xl bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white text-xs font-bold hover:brightness-110 transition"
                      >
                        {item.ctaLabel || 'Découvrir'}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenCharts}
                        className="mt-auto pt-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition cursor-pointer"
                      >
                        {item.ctaLabel || 'Découvrir'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Photo Ads & Visual Campaigns Gallery (alongside video ads) */}
      {photoAds.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#FFB800]" />
              Publicités & Affiches Photo
            </h2>
            <span className="text-[11px] font-bold text-purple-200/60">
              Rotation du {todayKey}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {photoAds.slice(0, 6).map((item) => (
              <article
                key={item.id}
                className="sonora-card-framed overflow-hidden flex flex-col justify-between group"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-black/40">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/70 border border-white/20 text-[10px] font-black text-amber-200">
                    Sponsorisé · Photo
                  </span>
                </div>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-black text-white truncate">{item.title}</p>
                    <p className="text-xs text-purple-200/65 truncate">{item.subtitle}</p>
                  </div>
                  {item.url && isSafeExternalUrl(item.url) ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => item.onClick?.()}
                      className="btn-spotify !min-h-[36px] !px-4 !py-1.5 !text-xs shrink-0"
                    >
                      {item.cta}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => item.onClick?.()}
                      className="btn-studio !min-h-[36px] !px-4 !py-1.5 !text-xs shrink-0"
                    >
                      {item.cta}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Scheduled paid sponsored placement (strictly eligible campaigns only) */}
      {homeAdCampaigns.length > 0 && onTrackAdEvent && (
        <section className="space-y-3">
          {homeAdCampaigns.slice(0, 2).map((ad) => (
            <SponsoredBannerSlot
              key={ad.id}
              campaign={ad}
              placement={ad.format}
              onTrackEvent={onTrackAdEvent}
              onOpenEntity={(camp) => {
                if (camp.format === 'sponsored_album' && camp.targetEntityId && onOpenAlbum) {
                  onOpenAlbum(camp.targetEntityId);
                } else if (camp.format === 'sponsored_artist' && camp.targetEntityId) {
                  const found = artists.find((a) => a.id === camp.targetEntityId || a.name === camp.targetEntityId);
                  if (found) onOpenArtistProfile(found);
                }
              }}
            />
          ))}
        </section>
      )}

      {/* Official Published Highlights (public view — zero admin labels) */}
      {officialPublications.filter((p) => p.status === 'PUBLISHED').length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#1DB954]" />
              À la une sur Sonora
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {officialPublications
              .filter((p) => p.status === 'PUBLISHED')
              .slice(0, 6)
              .map((pub) => (
                <article
                  key={pub.id}
                  className="sonora-card-framed overflow-hidden flex flex-col justify-between"
                >
                  {pub.previewDataUrl && (
                    <img
                      src={pub.previewDataUrl}
                      alt={pub.title}
                      className="w-full h-36 object-cover border-b border-white/10"
                    />
                  )}
                  <div className="p-4 space-y-2 flex-1 flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#1DB954]">
                      {pub.category}
                    </span>
                    <h3 className="text-base font-black text-white leading-snug">{pub.title}</h3>
                    <p className="text-xs text-purple-100/75 line-clamp-3 flex-1">
                      {pub.description}
                    </p>
                    {pub.targetUrl && isSafeExternalUrl(pub.targetUrl) && (
                      <a
                        href={pub.targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-spotify !min-h-[38px] !px-4 !py-1.5 !text-xs w-fit mt-2"
                      >
                        {pub.ctaLabel || 'Découvrir'}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
          </div>
        </section>
      )}

      {/* "Pour vous" horizontal card shelf with daily auto-rotation */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl md:text-2xl font-display font-bold text-white">
              Sélection du jour
            </h2>
            <p className="text-[11px] font-semibold text-purple-200/60">
              Renouvelée automatiquement chaque jour · Édition du {todayKey}
            </p>
          </div>
          <button
            onClick={onOpenSearch}
            className="text-xs font-semibold text-[#A855F7] hover:text-purple-300 cursor-pointer"
          >
            Voir tout &gt;
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {forYou.map((track) => {
            const active = currentTrack?.id === track.id;
            return (
              <div
                key={track.id}
                onClick={() => onPlayTrack(track, tracks)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onPlayTrack(track, tracks)}
                className="group bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] rounded-2xl p-2.5 transition-all cursor-pointer"
              >
                <div className="relative mb-2.5">
                  <CoverArt
                    src={track.coverPreview || track.coverUrl}
                    alt={track.title}
                    theme={track.coverTheme}
                    title={track.title}
                    isPodcast={track.synthPreset === 'podcast'}
                    className="w-full aspect-square"
                    rounded="rounded-xl"
                  />
                  <span
                    className={`absolute bottom-2 right-2 w-9 h-9 rounded-full bg-[#8B2DF5] text-white shadow-[0_0_16px_rgba(139,45,245,0.7)] flex items-center justify-center transition-all ${
                      active && isPlaying
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}
                  >
                    {active && isPlaying ? (
                      <Pause className="w-4 h-4 fill-white" />
                    ) : (
                      <Play className="w-4 h-4 fill-white ml-0.5" />
                    )}
                  </span>
                </div>
                <p className={`text-sm font-bold truncate ${active ? 'text-[#A855F7]' : 'text-white'}`}>
                  {track.title}
                </p>
                <p className="text-[11px] text-purple-200/55 truncate flex items-center gap-1 mt-0.5">
                  <span className="truncate">{track.artistName}</span>
                  {track.isBoosted && <Zap className="w-3 h-3 text-[#FFB800] shrink-0" />}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* "Artistes populaires" circular avatars opening ArtistProfileModal */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl md:text-2xl font-display font-bold text-white">
            Artistes populaires
          </h2>
          <span className="text-xs text-purple-200/50">Cliquez pour voir le profil</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-4">
          {artists.map((artist) => {
            const followed = followedArtistIds.includes(artist.id);
            const liveCount = artist.followers + (followed ? 1 : 0);
            return (
              <button
                key={artist.id}
                onClick={() => onOpenArtistProfile(artist)}
                className="group bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] rounded-2xl p-4 transition-all text-center flex flex-col items-center gap-3 cursor-pointer"
              >
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-[3px] bg-gradient-to-tr from-[#8B2DF5] via-[#FF007A] to-[#FF8A00]">
                  <CoverArt
                    src={artist.avatarUrl}
                    alt={artist.name}
                    theme={artist.coverTheme}
                    className="w-full h-full"
                    rounded="rounded-full"
                  />
                </div>
                <div className="min-w-0 w-full">
                  <p className="text-sm font-bold text-white truncate group-hover:text-[#A855F7] transition-colors">
                    {artist.name}
                  </p>
                  <p className="text-xs text-purple-200/55 truncate mt-0.5 tabular-nums">
                    {new Intl.NumberFormat('fr-FR', { notation: 'compact' }).format(liveCount)} abonnés
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Dynamic Admin-Managed & Auto-Renewed Music Catalogs */}
      {activeCatalogs.map((catalog) => {
        const catTracks = catalog.trackIds
          .map((id) => tracks.find((t) => t.id === id))
          .filter((t): t is Track => Boolean(t));
        if (catTracks.length === 0) return null;
        return (
          <section key={catalog.id} className="space-y-4">
            <div>
              <h2 className="text-xl md:text-2xl font-display font-bold text-white">
                {catalog.title}
              </h2>
              {catalog.description && (
                <p className="text-xs text-purple-200/55 mt-0.5">{catalog.description}</p>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {catTracks.map((trk) => {
                const active = currentTrack?.id === trk.id;
                return (
                  <div
                    key={trk.id}
                    onClick={() => onPlayTrack(trk, catTracks)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && onPlayTrack(trk, catTracks)}
                    className="group bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] rounded-2xl p-3 transition-colors cursor-pointer"
                  >
                    <div className="relative mb-3">
                      <CoverArt
                        src={trk.coverPreview || trk.coverUrl}
                        alt={trk.title}
                        theme={trk.coverTheme}
                        title={trk.title}
                        className="w-full aspect-square"
                        rounded="rounded-xl"
                      />
                      <span className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#1DB954] text-black flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all shadow-lg">
                        {active && isPlaying ? (
                          <Pause className="w-4 h-4 fill-black" />
                        ) : (
                          <Play className="w-4 h-4 fill-black ml-0.5" />
                        )}
                      </span>
                    </div>
                    <p className={`text-sm font-bold truncate ${active ? 'text-[#A855F7]' : 'text-white'}`}>
                      {trk.title}
                    </p>
                    <p className="text-xs text-purple-200/55 truncate mt-0.5">
                      {trk.artistName} · {trk.genre}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Playlists Section */}
      <section className="space-y-4">
        <h2 className="text-xl md:text-2xl font-display font-bold text-white">
          Playlists de la communauté
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.slice(0, 3).map((pl) => {
            const firstTrack = tracks.find((t) => pl.trackIds.includes(t.id));
            return (
              <div
                key={pl.id}
                onClick={() => onOpenPlaylist(pl.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onOpenPlaylist(pl.id)}
                className="group bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] rounded-2xl p-3.5 transition-colors cursor-pointer"
              >
                <div className="relative mb-3">
                  <CoverArt
                    src={firstTrack?.coverPreview || firstTrack?.coverUrl}
                    alt={pl.title}
                    theme={pl.coverTheme}
                    title={pl.title}
                    className="w-full aspect-video"
                    rounded="rounded-xl"
                  />
                </div>
                <p className="text-base font-bold text-white truncate">{pl.title}</p>
                <p className="text-xs text-purple-200/55 mt-1 line-clamp-2">{pl.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trending Tracklist with In-App Download & Report */}
      <section className="space-y-4">
        <h2 className="text-xl md:text-2xl font-display font-bold text-white">
          Titres les plus écoutés
        </h2>
        <div className="border border-[#241B40] rounded-2xl overflow-hidden bg-[#130E24]">
          {trending.map((track, idx) => {
            const active = currentTrack?.id === track.id;
            const liked = likedTrackIds.includes(track.id);
            const dl = downloadedTrackIds.includes(track.id);
            return (
              <div
                key={track.id}
                onClick={() => onPlayTrack(track, trending)}
                className="group grid grid-cols-[36px_1fr_auto_auto] md:grid-cols-[40px_1fr_90px_auto_52px] gap-3 md:gap-4 items-center px-3 md:px-4 py-2.5 hover:bg-[#1E1638] transition-colors cursor-pointer border-b last:border-b-0 border-[#241B40]/70"
              >
                <div className="text-center text-sm font-mono tabular-nums text-purple-200/50">
                  {active && isPlaying ? (
                    <Pause className="w-4 h-4 mx-auto text-[#A855F7] fill-[#A855F7]" />
                  ) : (
                    <>
                      <span className="group-hover:hidden">{idx + 1}</span>
                      <Play className="w-4 h-4 mx-auto hidden group-hover:block text-white fill-white" />
                    </>
                  )}
                </div>
                <div className="flex items-center gap-3 min-w-0">
                  <CoverArt
                    src={track.coverPreview || track.coverUrl}
                    alt={track.title}
                    theme={track.coverTheme}
                    className="w-10 h-10 shrink-0"
                    rounded="rounded-lg"
                  />
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate ${active ? 'text-[#A855F7]' : 'text-white'}`}>
                      {track.title}
                    </p>
                    <p className="text-xs text-purple-200/55 truncate">
                      {track.artistName} · {track.genre || 'Musique'}
                    </p>
                  </div>
                </div>
                <span className="hidden md:block text-xs font-mono tabular-nums text-purple-200/55 text-right">
                  {new Intl.NumberFormat('fr-FR').format(track.playsCount)}
                </span>
                <div
                  className="flex items-center gap-1 justify-end"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => onToggleLike(track.id)}
                    title="Favori"
                    className={`p-1.5 rounded-full cursor-pointer ${
                      liked ? 'text-[#1DB954]' : 'text-purple-200/50 hover:text-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-[#1DB954]' : ''}`} />
                  </button>
                  <button
                    onClick={() => onToggleDownload(track)}
                    title="Télécharger hors ligne dans Sonora"
                    className={`p-1.5 rounded-full cursor-pointer ${
                      dl ? 'text-[#1DB954]' : 'text-purple-200/50 hover:text-white'
                    }`}
                  >
                    {dl ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => onAddToPlaylist(track.id)}
                    title="Ajouter à une playlist"
                    className="hidden sm:flex p-1.5 rounded-full text-purple-200/50 hover:text-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onReportTrack(track)}
                    title="Signaler ce titre"
                    className="hidden sm:flex p-1.5 rounded-full text-purple-200/40 hover:text-rose-400 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-xs font-mono tabular-nums text-purple-200/55 text-right">
                  {formatDuration(track.durationSec)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sponsors & Partner Promotions */}
      {activeSponsors.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-display font-bold text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#FFB800]" />
            Sponsors & Partenaires
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeSponsors.slice(0, 6).map((ad) => (
              <div
                key={ad.id}
                className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4 flex flex-col justify-between gap-3"
                style={{ borderTopColor: ad.accentColor || '#8B2DF5', borderTopWidth: 2 }}
              >
                {ad.imageDataUrl && (
                  <img
                    src={ad.imageDataUrl}
                    alt={ad.title}
                    className="w-full h-28 object-cover rounded-xl"
                  />
                )}
                <div className="space-y-1">
                  <p
                    className="text-[11px] font-bold"
                    style={{ color: ad.accentColor || '#A855F7' }}
                  >
                    {ad.sponsorName} · {ad.budgetLabel || 'Partenaire'}
                  </p>
                  <p className="text-sm font-bold text-white">{ad.title}</p>
                  {ad.description && (
                    <p className="text-xs text-purple-200/60 line-clamp-2">{ad.description}</p>
                  )}
                </div>
                {ad.targetUrl ? (
                  <a
                    href={ad.targetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-white hover:text-[#A855F7]"
                  >
                    {ad.ctaLabel || 'Découvrir'} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <button
                    onClick={onOpenCharts}
                    className="text-left text-xs font-bold text-[#A855F7] hover:underline cursor-pointer"
                  >
                    {ad.ctaLabel || 'Découvrir'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Promo Videos */}
      {activeVideos.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-display font-bold text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-[#A855F7]" />
            Vidéos & Teasers officiels
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeVideos.slice(0, 6).map((vid) => (
              <div
                key={vid.id}
                onClick={async () => {
                  onTrackPromoVideoEvent?.(vid, 'view');
                  if (vid.videoLocalKey) {
                    const url = await getLocalVideoUrl(vid.videoLocalKey);
                    if (url) {
                      setPlayingVideoUrl(url);
                      return;
                    }
                  }
                  if (vid.videoUrl && isSafeExternalUrl(vid.videoUrl)) {
                    setPlayingVideoUrl(vid.videoUrl);
                    return;
                  }
                  if (vid.targetUrl && isSafeExternalUrl(vid.targetUrl)) {
                    onTrackPromoVideoEvent?.(vid, 'click');
                    const a = document.createElement('a');
                    a.href = vid.targetUrl;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    a.click();
                  }
                }}
                className="bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] rounded-2xl p-3.5 transition-colors cursor-pointer space-y-2.5"
              >
                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#0D0819] flex items-center justify-center">
                  {vid.imageDataUrl || vid.posterDataUrl ? (
                    <img
                      src={vid.imageDataUrl || vid.posterDataUrl}
                      alt={vid.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Video className="w-8 h-8 text-purple-300/30" />
                  )}
                  {(vid.videoLocalKey || vid.videoUrl) && (
                    <span className="absolute w-11 h-11 rounded-full bg-[#8B2DF5] text-white flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-white ml-0.5" />
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#A855F7]">
                    {vid.category || 'Vidéo'} · {vid.sponsorName || 'Sonora'}
                    {vid.metrics?.views ? ` · ${vid.metrics.views} vues` : ''}
                  </p>
                  <p className="text-sm font-bold text-white truncate">{vid.title}</p>
                  {vid.description && (
                    <p className="text-xs text-purple-200/60 line-clamp-2 mt-0.5">
                      {vid.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Music Styles */}
      {upcomingStyles.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Styles musicaux à venir sur Sonora</h2>
          <div className="flex flex-wrap gap-2">
            {upcomingStyles.map((st) => (
              <span
                key={st.id}
                className="px-3.5 py-1.5 rounded-full bg-[#130E24] border border-[#2C2050] text-xs font-semibold text-purple-100 inline-flex items-center gap-2"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: st.accentColor || '#8B2DF5' }}
                />
                {st.name}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Direct user-to-team messaging CTA (zero admin wording exposed to regular users) */}
      {onOpenMessages && (
        <section className="sonora-panel-framed p-6 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#130E24] via-[#191133] to-[#0B2219]">
          <div className="space-y-1 max-w-xl">
            <h2 className="text-lg font-black text-white">
              Une question, une suggestion ou un partenariat ?
            </h2>
            <p className="text-xs text-purple-200/75 leading-relaxed">
              Envoyez un message direct à l’équipe Sonora depuis votre messagerie dédiée et recevez
              une réponse dans votre compte.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMessages}
            className="btn-spotify !min-h-[48px] !px-6 shrink-0"
          >
            Écrire à l’équipe Sonora
          </button>
        </section>
      )}

      {playingVideoUrl && (
        <div
          onClick={() => setPlayingVideoUrl(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <video
            src={playingVideoUrl}
            controls
            autoPlay
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full max-h-[80vh] rounded-2xl border border-[#2C2050]"
          />
        </div>
      )}
    </div>
  );
};
