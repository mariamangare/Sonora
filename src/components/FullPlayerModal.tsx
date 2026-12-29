import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Flag,
  Heart,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  ShoppingBag,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import { Track } from '../types';
import { formatDuration } from '../utils/audioEngine';
import { STUDIO_LYRICS_BY_PRESET } from '../data/seedData';
import { CoverArt } from './CoverArt';

interface FullPlayerModalProps {
  open: boolean;
  track: Track | null;
  isPlaying: boolean;
  progressSec: number;
  durationSec: number;
  shuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  isLiked: boolean;
  isDownloaded: boolean;
  isPurchased?: boolean;
  unitPriceLabel?: string;
  onClose: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (sec: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: () => void;
  onToggleDownload: () => void;
  onBuyTrack?: (track: Track) => void;
  onOpenAlbum?: (albumName: string) => void;
  onOpenArtist: (artistName: string) => void;
  onReportTrack: (track: Track) => void;
}

const EQ_BARS = [
  18, 34, 52, 72, 42, 65, 92, 58, 80, 44, 68, 96, 54, 76, 38, 62,
  86, 48, 70, 56, 82, 40, 60, 74, 46, 88, 52, 66, 36, 50, 28, 22,
];

export const FullPlayerModal: React.FC<FullPlayerModalProps> = ({
  open,
  track,
  isPlaying,
  progressSec,
  durationSec,
  shuffle,
  repeatMode,
  isLiked,
  isDownloaded,
  isPurchased = false,
  unitPriceLabel,
  onClose,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onToggleDownload,
  onBuyTrack,
  onOpenAlbum,
  onOpenArtist,
  onReportTrack,
}) => {
  const [panel, setPanel] = useState<'cover' | 'lyrics' | 'credits'>('cover');

  if (!open || !track) return null;

  const safeDuration = Math.max(1, durationSec);
  const progressPct = Math.min(100, (progressSec / safeDuration) * 100);
  const coverSrc = track.coverPreview || track.coverUrl;
  const lyricsLines = track.lyrics
    ? track.lyrics.split('\n').filter(Boolean)
    : STUDIO_LYRICS_BY_PRESET[track.synthPreset] || [
        'Laissez-vous porter par la musique sur Sonora.',
      ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090612]/95 backdrop-blur-xl overflow-hidden">
      {/* Ambient blurred artwork backdrop */}
      {coverSrc && (
        <img
          src={coverSrc}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-30 blur-3xl scale-110 pointer-events-none"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#090612]/70 via-[#120A26]/75 to-[#090612] pointer-events-none" />

      {/* Inner shell */}
      <div className="relative w-full max-w-lg h-full sm:h-auto sm:max-h-[94vh] flex flex-col justify-between px-5 sm:px-7 py-5 sm:py-6 overflow-y-auto sonora-scroll">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            aria-label="Réduire le lecteur"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
          <div className="text-center min-w-0">
            <p className="text-[11px] uppercase tracking-widest text-purple-200/60 font-semibold">
              Lecture en cours
            </p>
            <button
              onClick={() => {
                if (track.album && onOpenAlbum) {
                  onClose();
                  onOpenAlbum(track.album);
                }
              }}
              className="text-xs text-white/85 hover:text-[#A855F7] truncate font-medium cursor-pointer"
            >
              {track.album || track.genre || 'Sonora Originals'}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleDownload}
              title={
                isDownloaded
                  ? 'Disponible hors ligne dans Sonora uniquement'
                  : 'Télécharger dans l’application (privé)'
              }
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isDownloaded
                  ? 'bg-[#1DB954]/20 text-[#1DB954]'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {isDownloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            </button>
            <button
              onClick={() => onReportTrack(track)}
              title="Signaler ce titre"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-rose-500/25 hover:text-rose-300 flex items-center justify-center text-white/80 transition-colors cursor-pointer"
            >
              <Flag className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cover, Lyrics, or Credits view */}
        <div className="my-5 flex-1 flex flex-col justify-center">
          {panel === 'lyrics' ? (
            <div className="rounded-3xl bg-[#130E24]/85 border border-[#2C2050] p-5 max-h-[340px] overflow-y-auto sonora-scroll">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#A855F7]" />
                  Paroles
                </h3>
                <button
                  onClick={() => setPanel('cover')}
                  className="text-xs text-purple-200/70 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Pochette
                </button>
              </div>
              <div className="space-y-3">
                {lyricsLines.map((line, i) => (
                  <p
                    key={i}
                    className={`text-base leading-relaxed font-medium ${
                      i === Math.floor((progressPct / 100) * lyricsLines.length)
                        ? 'text-white font-bold drop-shadow-[0_0_12px_rgba(168,85,247,0.7)]'
                        : 'text-purple-100/55'
                    }`}
                  >
                    {line}
                  </p>
                ))}
              </div>
            </div>
          ) : panel === 'credits' ? (
            <div className="rounded-3xl bg-[#130E24]/90 border border-[#2C2050] p-5 max-h-[340px] overflow-y-auto sonora-scroll space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FFB800]" />
                  Crédits musicaux & droits
                </h3>
                <button
                  onClick={() => setPanel('cover')}
                  className="text-xs text-purple-200/70 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Pochette
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-purple-200/55">Artiste principal</p>
                  <p className="text-white font-semibold mt-0.5">{track.artistName}</p>
                </div>
                <div>
                  <p className="text-purple-200/55">Producteur</p>
                  <p className="text-white font-semibold mt-0.5">{track.credits?.producer || 'Non renseigné'}</p>
                </div>
                <div>
                  <p className="text-purple-200/55">Compositeur</p>
                  <p className="text-white font-semibold mt-0.5">{track.credits?.composer || track.artistName}</p>
                </div>
                <div>
                  <p className="text-purple-200/55">Parolier</p>
                  <p className="text-white font-semibold mt-0.5">{track.credits?.lyricist || 'Non renseigné'}</p>
                </div>
                <div>
                  <p className="text-purple-200/55">Ayant droit / Label</p>
                  <p className="text-white font-semibold mt-0.5">
                    {track.credits?.rightsHolder || track.credits?.label || 'Indépendant'}
                  </p>
                </div>
                <div>
                  <p className="text-purple-200/55">Code ISRC</p>
                  <p className="text-white font-mono mt-0.5">{track.credits?.isrc || '—'}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <div className="relative w-full max-w-[320px] aspect-square rounded-3xl overflow-hidden shadow-[0_24px_60px_rgba(139,45,245,0.35)] border border-white/10">
                <CoverArt
                  src={coverSrc}
                  alt={track.title}
                  theme={track.coverTheme}
                  title={track.title}
                  isPodcast={track.synthPreset === 'podcast'}
                  className="w-full h-full"
                  rounded="rounded-3xl"
                />
              </div>
            </div>
          )}
        </div>

        {/* Title, artist, like */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-2xl font-display font-extrabold text-white truncate">
                {track.title}
              </h2>
              <button
                onClick={() => {
                  onClose();
                  onOpenArtist(track.artistName);
                }}
                className="text-sm text-purple-200/75 hover:text-[#A855F7] transition-colors truncate cursor-pointer"
              >
                {track.artistName}
              </button>
            </div>
            <button
              onClick={onToggleLike}
              aria-label={isLiked ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                isLiked ? 'text-[#1DB954] scale-105' : 'text-purple-100/70 hover:text-white'
              }`}
            >
              <Heart className={`w-6 h-6 ${isLiked ? 'fill-[#1DB954]' : ''}`} />
            </button>
          </div>

          {/* Violet Scrubber */}
          <div className="space-y-1.5">
            <div className="relative flex items-center h-5 group">
              <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden pointer-events-none">
                <div
                  className="h-full bg-gradient-to-r from-[#8B2DF5] via-[#C026D3] to-[#FF007A]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={safeDuration}
                value={Math.min(progressSec, safeDuration)}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Position de lecture"
                className="sonora-slider always-thumb absolute inset-0 w-full"
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-purple-200/65">
              <span>{formatDuration(progressSec)}</span>
              <span>{formatDuration(safeDuration)}</span>
            </div>
          </div>

          {/* Main Playback Controls */}
          <div className="flex items-center justify-between px-1">
            <button
              onClick={onToggleShuffle}
              aria-label="Lecture aléatoire"
              className={`p-2 transition-colors cursor-pointer ${
                shuffle ? 'text-[#A855F7]' : 'text-purple-200/65 hover:text-white'
              }`}
            >
              <Shuffle className="w-5 h-5" />
            </button>
            <button
              onClick={onPrev}
              aria-label="Titre précédent"
              className="p-2 text-white hover:text-[#A855F7] transition-colors cursor-pointer"
            >
              <SkipBack className="w-7 h-7 fill-current" />
            </button>
            <button
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
              className="w-16 h-16 rounded-full bg-[#8B2DF5] hover:bg-[#A855F7] shadow-[0_0_32px_rgba(139,45,245,0.65)] active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
            >
              {isPlaying ? (
                <Pause className="w-7 h-7 fill-white" />
              ) : (
                <Play className="w-7 h-7 fill-white ml-1" />
              )}
            </button>
            <button
              onClick={onNext}
              aria-label="Titre suivant"
              className="p-2 text-white hover:text-[#A855F7] transition-colors cursor-pointer"
            >
              <SkipForward className="w-7 h-7 fill-current" />
            </button>
            <button
              onClick={onCycleRepeat}
              aria-label="Répétition"
              className={`p-2 transition-colors cursor-pointer ${
                repeatMode !== 'off' ? 'text-[#A855F7]' : 'text-purple-200/65 hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-5 h-5" />
              ) : (
                <Repeat className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Lyrics, Credits & Individual Purchase action row */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPanel((p) => (p === 'lyrics' ? 'cover' : 'lyrics'))}
              className={`flex-1 flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer ${
                panel === 'lyrics'
                  ? 'bg-[#8B2DF5]/25 border-[#8B2DF5] text-white'
                  : 'bg-white/8 hover:bg-white/14 border-white/10 text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[#A855F7]" />
                Paroles
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-purple-200/70" />
            </button>
            <button
              onClick={() => setPanel((p) => (p === 'credits' ? 'cover' : 'credits'))}
              className={`flex-1 flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer ${
                panel === 'credits'
                  ? 'bg-[#FFB800]/20 border-[#FFB800]/60 text-white'
                  : 'bg-white/8 hover:bg-white/14 border-white/10 text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FFB800]" />
                Crédits
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-purple-200/70" />
            </button>
          </div>
          {onBuyTrack && unitPriceLabel && (
            <button
              onClick={() => {
                if (!isPurchased) {
                  onClose();
                  onBuyTrack(track);
                }
              }}
              disabled={isPurchased}
              className={`w-full py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-2 ${
                isPurchased
                  ? 'bg-amber-500/20 border border-amber-400/40 text-amber-300'
                  : 'btn-sunset cursor-pointer'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              {isPurchased
                ? 'Acheté individuellement — Re-téléchargeable sans repayer'
                : `Acheter ce titre (${unitPriceLabel})`}
            </button>
          )}

          {/* Animated violet equalizer visualizer */}
          <div className="h-12 flex items-end justify-between gap-[3px] px-1 pt-1" aria-hidden="true">
            {EQ_BARS.map((h, i) => (
              <span
                key={i}
                className={`flex-1 rounded-t-sm bg-gradient-to-t from-[#6D28D9] via-[#A855F7] to-[#FF007A] ${
                  isPlaying ? 'sonora-eq-bar' : 'sonora-eq-bar-paused'
                }`}
                style={{
                  height: `${h}%`,
                  animationDelay: `${(i % 8) * 0.11}s`,
                  animationDuration: `${0.65 + (i % 5) * 0.14}s`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
