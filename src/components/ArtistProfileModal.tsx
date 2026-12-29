import React, { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Download,
  Flag,
  Heart,
  Play,
  Share2,
  Trophy,
  Video,
} from 'lucide-react';
import { ArtistProfile, CreatorTrophyAward, PromoVideo, Track } from '../types';
import { formatDuration } from '../utils/audioEngine';
import { CoverArt } from './CoverArt';

interface ArtistProfileModalProps {
  artist: ArtistProfile | null;
  tracks: Track[];
  promoVideos: PromoVideo[];
  creatorTrophies?: CreatorTrophyAward[];
  isFollowing: boolean;
  likedTrackIds: string[];
  downloadedTrackIds: string[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onClose: () => void;
  onToggleFollow: (artistId: string) => void;
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onToggleDownload: (track: Track) => void;
  onReportTrack: (track: Track) => void;
  onReportArtist: (artist: ArtistProfile) => void;
  onOpenAlbum?: (albumName: string) => void;
  onNotify: (msg: string) => void;
}

export const ArtistProfileModal: React.FC<ArtistProfileModalProps> = ({
  artist,
  tracks,
  promoVideos,
  creatorTrophies = [],
  isFollowing,
  likedTrackIds,
  downloadedTrackIds,
  currentTrackId,
  isPlaying,
  onClose,
  onToggleFollow,
  onPlayTrack,
  onToggleLike,
  onToggleDownload,
  onReportTrack,
  onReportArtist,
  onOpenAlbum,
  onNotify,
}) => {
  const [tab, setTab] = useState<'titres' | 'albums' | 'videos' | 'trophees' | 'apropos'>('titres');

  if (!artist) return null;

  const artistTrophies = creatorTrophies.filter(
    (aw) =>
      aw.publicShowcase !== false &&
      (aw.creatorUid === artist.ownerUid ||
        aw.creatorUid === artist.id ||
        aw.creatorName.toLowerCase() === artist.name.toLowerCase())
  );

  const artistTracks = tracks.filter(
    (t) =>
      t.artistId === artist.id ||
      t.artistName.toLowerCase() === artist.name.toLowerCase()
  );

  const albums = Array.from(
    new Map(
      artistTracks.map((t) => [t.album || 'Singles', { name: t.album || 'Singles', track: t }])
    ).values()
  );

  const totalPlays = artistTracks.reduce((sum, t) => sum + (t.playsCount || 0), 0);

  const handleShare = () => {
    try {
      navigator.clipboard?.writeText(`${window.location.origin}/#artist=${artist.id}`);
    } catch {
      // ignore clipboard errors
    }
    onNotify(`Lien du profil ${artist.name} copié.`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#090612]/95 backdrop-blur-lg flex items-center justify-center sm:p-4 overflow-y-auto">
      <div className="w-full max-w-2xl h-full sm:h-auto sm:max-h-[92vh] bg-[#0D0819] sm:rounded-3xl border border-[#241B40] overflow-y-auto sonora-scroll flex flex-col">
        {/* Banner header */}
        <div className="relative h-64 sm:h-72 shrink-0 overflow-hidden">
          <CoverArt
            src={artist.avatarUrl}
            alt={artist.name}
            theme={artist.coverTheme}
            title={artist.name}
            className="w-full h-full object-cover object-top"
            rounded="rounded-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0819] via-[#0D0819]/45 to-black/30" />

          <button
            onClick={onClose}
            aria-label="Retour"
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            onClick={() => onReportArtist(artist)}
            title="Signaler ce compte"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/45 hover:bg-rose-500/40 text-white flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm"
          >
            <Flag className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-5 right-5">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-white drop-shadow">
                {artist.name}
              </h2>
              {artist.verified && (
                <BadgeCheck className="w-6 h-6 text-[#3B82F6] fill-[#3B82F6]/20 shrink-0" />
              )}
            </div>
            <p className="text-sm text-purple-100/80 mt-1 tabular-nums">
              {new Intl.NumberFormat('fr-FR').format(artist.followers + (isFollowing ? 1 : 0))}{' '}
              abonnés · {new Intl.NumberFormat('fr-FR').format(artist.monthlyListeners)} auditeurs / mois
            </p>
          </div>
        </div>

        {/* Action row */}
        <div className="px-5 pt-4 pb-3 flex items-center gap-3 flex-wrap">
          <button
            onClick={() => onToggleFollow(artist.id)}
            className={`px-7 py-2.5 rounded-full font-bold text-sm transition-all cursor-pointer active:scale-95 ${
              isFollowing
                ? 'bg-[#8B2DF5]/25 text-white border border-[#8B2DF5]'
                : 'bg-white text-black hover:bg-purple-100'
            }`}
          >
            {isFollowing ? 'Abonné' : 'S’abonner'}
          </button>
          <button
            onClick={() => artistTracks[0] && onPlayTrack(artistTracks[0], artistTracks)}
            disabled={artistTracks.length === 0}
            className="btn-spotify px-5 py-2.5 text-sm"
          >
            <Play className="w-4 h-4 fill-black" />
            Écouter
          </button>
          <button
            onClick={handleShare}
            aria-label="Partager le profil"
            className="w-10 h-10 rounded-full bg-[#1C1433] hover:bg-[#2A1F4B] border border-[#2D2152] text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 flex items-center gap-5 border-b border-[#241B40] overflow-x-auto">
          {(
            [
              { id: 'titres', label: 'Titres' },
              { id: 'albums', label: 'Albums' },
              { id: 'videos', label: 'Vidéos' },
              { id: 'trophees', label: `Trophées (${artistTrophies.length})` },
              { id: 'apropos', label: 'À propos' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'border-[#8B2DF5] text-white'
                  : 'border-transparent text-purple-200/55 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5 flex-1 space-y-2.5">
          {tab === 'titres' &&
            (artistTracks.length === 0 ? (
              <p className="text-sm text-purple-200/55 py-6 text-center">
                Aucun titre publié pour le moment par cet artiste.
              </p>
            ) : (
              artistTracks.map((trk) => {
                const active = currentTrackId === trk.id;
                const liked = likedTrackIds.includes(trk.id);
                const dl = downloadedTrackIds.includes(trk.id);
                return (
                  <div
                    key={trk.id}
                    className={`flex items-center gap-3 p-2.5 rounded-2xl transition-colors ${
                      active
                        ? 'bg-[#8B2DF5]/20 border border-[#8B2DF5]/40'
                        : 'hover:bg-[#19122E] border border-transparent'
                    }`}
                  >
                    <button
                      onClick={() => onPlayTrack(trk, artistTracks)}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <CoverArt
                        src={trk.coverPreview || trk.coverUrl}
                        alt={trk.title}
                        theme={trk.coverTheme}
                        title={trk.title}
                        className="w-12 h-12 shrink-0"
                        rounded="rounded-xl"
                      />
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-semibold truncate ${active ? 'text-[#A855F7]' : 'text-white'}`}>
                          {trk.title}
                        </p>
                        <p className="text-xs text-purple-200/60 truncate tabular-nums">
                          {new Intl.NumberFormat('fr-FR').format(trk.playsCount)} écoutes ·{' '}
                          {formatDuration(trk.durationSec)}
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => onToggleLike(trk.id)}
                      className={`p-2 cursor-pointer ${liked ? 'text-[#1DB954]' : 'text-purple-200/55 hover:text-white'}`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-[#1DB954]' : ''}`} />
                    </button>
                    <button
                      onClick={() => onToggleDownload(trk)}
                      title="Télécharger dans Sonora"
                      className={`p-2 cursor-pointer ${dl ? 'text-[#1DB954]' : 'text-purple-200/55 hover:text-white'}`}
                    >
                      {dl ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => onReportTrack(trk)}
                      title="Signaler ce titre"
                      className="p-2 text-purple-200/45 hover:text-rose-400 cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onPlayTrack(trk, artistTracks)}
                      className="w-9 h-9 rounded-full bg-[#241B40] hover:bg-[#8B2DF5] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Play className={`w-4 h-4 fill-white ml-0.5 ${active && isPlaying ? 'text-[#1DB954]' : ''}`} />
                    </button>
                  </div>
                );
              })
            ))}

          {tab === 'albums' && (
            <div className="grid grid-cols-2 gap-3.5">
              {albums.map((alb) => (
                <button
                  key={alb.name}
                  onClick={() => {
                    if (onOpenAlbum) {
                      onClose();
                      onOpenAlbum(alb.name);
                    } else {
                      onPlayTrack(alb.track, artistTracks);
                    }
                  }}
                  className="rounded-2xl bg-[#16102A] hover:bg-[#21183D] border border-[#241B40] p-3 text-left transition-colors cursor-pointer"
                >
                  <CoverArt
                    src={alb.track.coverPreview || alb.track.coverUrl}
                    alt={alb.name}
                    theme={alb.track.coverTheme}
                    title={alb.name}
                    className="w-full aspect-square mb-2.5"
                    rounded="rounded-xl"
                  />
                  <p className="text-sm font-bold text-white truncate">{alb.name}</p>
                  <p className="text-xs text-purple-200/55">Album · {artist.genre}</p>
                </button>
              ))}
            </div>
          )}

          {tab === 'videos' && (
            <div className="space-y-3">
              {promoVideos.length === 0 ? (
                <p className="text-sm text-purple-200/55 py-6 text-center">
                  Aucune vidéo disponible actuellement.
                </p>
              ) : (
                promoVideos.slice(0, 4).map((vid) => (
                  <div
                    key={vid.id}
                    className="rounded-2xl bg-[#16102A] border border-[#241B40] p-3.5 flex items-center gap-3"
                  >
                    <div className="w-16 h-12 rounded-xl bg-[#251C45] flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5 text-[#A855F7]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{vid.title}</p>
                      <p className="text-xs text-purple-200/55 line-clamp-1">{vid.description}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'trophees' && (
            <div className="space-y-3">
              {artistTrophies.length === 0 ? (
                <p className="text-sm text-purple-200/55 py-8 text-center">
                  Aucun trophée ou distinction affiché pour le moment.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {artistTrophies.map((aw) => (
                    <div
                      key={aw.id}
                      className="rounded-2xl border border-[#FFB800]/35 bg-[#16102A] overflow-hidden flex flex-col"
                    >
                      {aw.catalogCardDataUrl || aw.customImageDataUrl ? (
                        <img
                          src={aw.catalogCardDataUrl || aw.customImageDataUrl}
                          alt={aw.trophyName}
                          className="w-full h-48 object-cover bg-black"
                        />
                      ) : (
                        <div className="w-full h-36 bg-gradient-to-br from-[#2C1F08] to-[#120D1F] flex items-center justify-center">
                          <Trophy className="w-12 h-12 text-[#FFB800]" />
                        </div>
                      )}
                      <div className="p-3.5 space-y-1">
                        <p className="text-sm font-extrabold text-white">{aw.trophyName}</p>
                        <p className="text-[11px] font-bold text-[#FFB800]">{aw.category}</p>
                        <p className="text-xs text-purple-100/80 leading-relaxed">{aw.reason}</p>
                        {aw.sponsorName && (
                          <div className="pt-2 flex items-center gap-2 text-[10px] text-emerald-300 font-bold">
                            {aw.sponsorLogoDataUrl && (
                              <img src={aw.sponsorLogoDataUrl} alt={aw.sponsorName} className="w-5 h-5 rounded object-cover" />
                            )}
                            <span>Sponsor officiel : {aw.sponsorName}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'apropos' && (
            <div className="rounded-2xl bg-[#16102A] border border-[#241B40] p-5 space-y-3 text-sm">
              {artist.bio && (
                <p className="text-sm text-purple-100/85 leading-relaxed pb-2 border-b border-[#241B40]">
                  {artist.bio}
                </p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-purple-200/60">Profil / Rôle</span>
                <span className="text-white font-semibold">{artist.roleLabel || 'Artiste'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-200/60">Genre principal</span>
                <span className="text-white font-semibold">{artist.genre}</span>
              </div>
              {artist.publicInfo && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-purple-200/60 shrink-0">Informations publiques</span>
                  <span className="text-purple-100 text-xs text-right truncate">{artist.publicInfo}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-purple-200/60">Titres publiés</span>
                <span className="text-white font-semibold tabular-nums">{artistTracks.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-200/60">Écoutes cumulées</span>
                <span className="text-white font-semibold tabular-nums">
                  {new Intl.NumberFormat('fr-FR').format(totalPlays)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-200/60">Statut de certification</span>
                <span className={artist.verified ? 'text-[#3B82F6] font-semibold' : 'text-purple-200/55'}>
                  {artist.verified ? 'Artiste certifié' : 'En attente de certification'}
                </span>
              </div>
              <p className="pt-2 border-t border-[#241B40] text-xs text-purple-200/55 leading-relaxed">
                Les statistiques d’écoutes ne garantissent pas automatiquement une rémunération. La
                monétisation et la certification officielle sont attribuées manuellement par
                l’administration Sonora.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
