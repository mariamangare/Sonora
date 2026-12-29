import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Disc3,
  Download,
  Heart,
  Music,
  Pause,
  Play,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { PaymentConfig, Track } from '../types';
import { formatDuration } from '../utils/audioEngine';
import { formatMoney } from '../utils/mediaStorage';
import { CoverArt } from './CoverArt';

interface AlbumDetailModalProps {
  albumName: string | null;
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: string[];
  downloadedTrackIds: string[];
  purchasedTrackIds: string[];
  paymentConfig: PaymentConfig;
  onClose: () => void;
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onToggleDownload: (track: Track) => void;
  onDownloadAll: (tracks: Track[]) => void;
  onBuyTrack: (track: Track) => void;
  onOpenArtist: (artistName: string) => void;
}

export const AlbumDetailModal: React.FC<AlbumDetailModalProps> = ({
  albumName,
  tracks,
  currentTrack,
  isPlaying,
  likedTrackIds,
  downloadedTrackIds,
  purchasedTrackIds,
  paymentConfig,
  onClose,
  onPlayTrack,
  onToggleLike,
  onToggleDownload,
  onDownloadAll,
  onBuyTrack,
  onOpenArtist,
}) => {
  const [showCredits, setShowCredits] = useState(false);

  if (!albumName) return null;

  const albumTracks = tracks.filter(
    (t) => (t.album || 'Single').toLowerCase() === albumName.toLowerCase()
  );
  const heroTrack = albumTracks[0];
  const totalSec = albumTracks.reduce((acc, t) => acc + t.durationSec, 0);
  const releaseLabel =
    heroTrack?.releaseType === 'ep'
      ? 'EP'
      : heroTrack?.releaseType === 'album' || albumTracks.length > 2
        ? 'Album'
        : 'Single';

  return (
    <div className="fixed inset-0 z-50 bg-[#090612]/95 backdrop-blur-xl overflow-y-auto sonora-scroll p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-6 pb-16">
        <button
          onClick={onClose}
          className="inline-flex items-center gap-2 text-sm text-purple-200/75 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </button>

        {/* Album Header */}
        <div className="rounded-3xl bg-[#130E24] border border-[#241B40] p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-end gap-6 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#8B2DF5]/20 blur-3xl pointer-events-none" />
          <CoverArt
            src={heroTrack?.coverPreview || heroTrack?.coverUrl}
            alt={albumName}
            theme={heroTrack?.coverTheme || 'violet'}
            title={albumName}
            className="w-44 h-44 sm:w-52 sm:h-52 shrink-0 shadow-[0_18px_48px_rgba(139,45,245,0.35)]"
            rounded="rounded-2xl"
          />
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5 z-10">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#A855F7]">
              <Disc3 className="w-3.5 h-3.5" />
              {releaseLabel} · Sonora
            </span>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-white truncate">
              {albumName}
            </h1>
            {heroTrack && (
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-sm text-purple-200/75">
                <button
                  onClick={() => {
                    onClose();
                    onOpenArtist(heroTrack.artistName);
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#A855F7] cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#A855F7]" />
                  {heroTrack.artistName}
                </button>
                <span>·</span>
                <span>{heroTrack.genre || 'Musique'}</span>
                <span>·</span>
                <span className="tabular-nums">
                  {albumTracks.length} titre{albumTracks.length > 1 ? 's' : ''} ·{' '}
                  {Math.max(1, Math.round(totalSec / 60))} min
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-2">
              {albumTracks.length > 0 && (
                <>
                  <button
                    onClick={() => onPlayTrack(albumTracks[0], albumTracks)}
                    className="btn-spotify px-7 py-2.5 text-sm cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    Écouter gratuitement
                  </button>
                  <button
                    onClick={() => onDownloadAll(albumTracks)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1C1433] hover:bg-[#2A1F4B] border border-[#2C2050] text-xs font-semibold text-white cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#1DB954]" />
                    Tout télécharger
                  </button>
                </>
              )}
              <button
                onClick={() => setShowCredits((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1C1433] hover:bg-[#2A1F4B] border border-[#2C2050] text-xs font-semibold text-purple-100 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#FFB800]" />
                {showCredits ? 'Masquer crédits' : 'Crédits & droits'}
              </button>
            </div>
          </div>
        </div>

        {/* Credits panel */}
        {showCredits && heroTrack && (
          <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-purple-200/55 uppercase tracking-wide font-semibold">Artiste principal</p>
              <p className="text-white font-semibold mt-0.5">{heroTrack.artistName}</p>
            </div>
            <div>
              <p className="text-purple-200/55 uppercase tracking-wide font-semibold">Producteur</p>
              <p className="text-white font-semibold mt-0.5">
                {heroTrack.credits?.producer || 'Non renseigné'}
              </p>
            </div>
            <div>
              <p className="text-purple-200/55 uppercase tracking-wide font-semibold">Compositeur</p>
              <p className="text-white font-semibold mt-0.5">
                {heroTrack.credits?.composer || heroTrack.artistName}
              </p>
            </div>
            <div>
              <p className="text-purple-200/55 uppercase tracking-wide font-semibold">Parolier</p>
              <p className="text-white font-semibold mt-0.5">
                {heroTrack.credits?.lyricist || 'Non renseigné'}
              </p>
            </div>
            <div>
              <p className="text-purple-200/55 uppercase tracking-wide font-semibold">Ayant droit / Label</p>
              <p className="text-white font-semibold mt-0.5">
                {heroTrack.credits?.rightsHolder || heroTrack.credits?.label || 'Indépendant'}
              </p>
            </div>
            <div>
              <p className="text-purple-200/55 uppercase tracking-wide font-semibold">Code ISRC</p>
              <p className="text-white font-mono mt-0.5">
                {heroTrack.credits?.isrc || 'En attente d’attribution'}
              </p>
            </div>
          </div>
        )}

        {/* Tracklist */}
        <div className="rounded-2xl bg-[#130E24] border border-[#241B40] overflow-hidden">
          {albumTracks.length === 0 ? (
            <div className="p-10 text-center text-sm text-purple-200/60">
              Aucun titre trouvé pour cet album.
            </div>
          ) : (
            albumTracks.map((track, idx) => {
              const active = currentTrack?.id === track.id;
              const liked = likedTrackIds.includes(track.id);
              const dl = downloadedTrackIds.includes(track.id);
              const purchased = purchasedTrackIds.includes(track.id);
              const unitPrice = track.forSale && track.price && track.price > 0 ? track.price : 0;

              return (
                <div
                  key={track.id}
                  onClick={() => onPlayTrack(track, albumTracks)}
                  className="group flex items-center gap-3.5 px-4 py-3 hover:bg-[#1D1536] border-b last:border-b-0 border-[#241B40]/70 transition-colors cursor-pointer"
                >
                  <div className="w-7 text-center text-xs font-mono text-purple-200/50 shrink-0">
                    {active && isPlaying ? (
                      <Pause className="w-4 h-4 mx-auto text-[#A855F7] fill-[#A855F7]" />
                    ) : (
                      <>
                        <span className="group-hover:hidden">{idx + 1}</span>
                        <Play className="w-4 h-4 mx-auto hidden group-hover:block text-white fill-white" />
                      </>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className={`text-sm font-bold truncate ${active ? 'text-[#A855F7]' : 'text-white'}`}>
                        {track.title}
                      </p>
                      {purchased && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold shrink-0">
                          Acheté
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-purple-200/55 truncate">
                      {track.artistName} · {track.playsCount.toLocaleString('fr-FR')} écoutes
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {unitPrice > 0 && !purchased && (
                      <button
                        onClick={() => onBuyTrack(track)}
                        className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-300 text-[11px] font-bold cursor-pointer"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        {formatMoney(unitPrice, paymentConfig.currencySymbol)}
                      </button>
                    )}
                    <button
                      onClick={() => onToggleLike(track.id)}
                      className={`p-1.5 cursor-pointer ${liked ? 'text-[#1DB954]' : 'text-purple-200/50 hover:text-white'}`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-[#1DB954]' : ''}`} />
                    </button>
                    <button
                      onClick={() => onToggleDownload(track)}
                      title={purchased ? 'Télécharger (achat définitif)' : 'Télécharger hors ligne'}
                      className={`p-1.5 cursor-pointer ${dl ? 'text-[#1DB954]' : 'text-purple-200/50 hover:text-white'}`}
                    >
                      {dl ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                    </button>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-purple-200/55 w-11 text-right shrink-0">
                    {formatDuration(track.durationSec)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Gallery images if artist attached any */}
        {heroTrack?.galleryImages && heroTrack.galleryImages.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-display font-bold text-white flex items-center gap-2">
              <Music className="w-4 h-4 text-[#A855F7]" />
              Photos officielles de la sortie
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {heroTrack.galleryImages.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={`${albumName} photo ${i + 1}`}
                  className="w-full h-40 object-cover rounded-2xl border border-[#241B40]"
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
