import React from 'react';
import {
  Check,
  Download,
  Heart,
  ListMusic,
  Maximize2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Track } from '../types';
import { formatDuration } from '../utils/audioEngine';
import { CoverArt } from './CoverArt';

interface PlayerBarProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  progressSec: number;
  durationSec: number;
  shuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  volume: number;
  muted: boolean;
  isLiked: boolean;
  isDownloaded: boolean;
  audioQuality: string;
  drawerTab: 'lyrics' | 'queue' | null;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (sec: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleLike: () => void;
  onToggleDownload: () => void;
  onToggleDrawer: (tab: 'lyrics' | 'queue') => void;
  onOpenFullPlayer: () => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  currentTrack,
  isPlaying,
  progressSec,
  durationSec,
  shuffle,
  repeatMode,
  volume,
  muted,
  isLiked,
  isDownloaded,
  audioQuality,
  drawerTab,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onVolumeChange,
  onToggleMute,
  onToggleLike,
  onToggleDownload,
  onToggleDrawer,
  onOpenFullPlayer,
}) => {
  const safeDuration = Math.max(1, durationSec);
  const progressPct = Math.min(100, (progressSec / safeDuration) * 100);
  const volPct = muted ? 0 : volume * 100;

  return (
    <footer className="h-[78px] md:h-[92px] bg-[#0F0A1D]/98 backdrop-blur-md border-t-2 border-[#2F2358] px-3 md:px-5 flex items-center justify-between gap-3 md:gap-4 shrink-0 z-30 shadow-[0_-12px_36px_rgba(0,0,0,0.55)]">
      {/* Left: current track (clickable to open full-screen player) */}
      <div className="flex items-center gap-2.5 md:gap-3 min-w-0 w-[44%] md:w-[30%] max-w-[360px]">
        {currentTrack ? (
          <>
            <button
              onClick={onOpenFullPlayer}
              className="flex items-center gap-2.5 md:gap-3 min-w-0 flex-1 text-left group cursor-pointer"
              title="Ouvrir le lecteur plein écran"
            >
              <div className="relative shrink-0">
                <CoverArt
                  src={currentTrack.coverPreview || currentTrack.coverUrl}
                  alt={currentTrack.title}
                  theme={currentTrack.coverTheme}
                  title={currentTrack.title}
                  isPodcast={currentTrack.synthPreset === 'podcast'}
                  className="w-11 h-11 md:w-14 md:h-14 ring-2 ring-[#3A2B6B]"
                  rounded="rounded-xl"
                />
                <span className="absolute inset-0 rounded-xl bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Maximize2 className="w-4 h-4 text-white" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-white truncate group-hover:text-[#1DB954] transition-colors">
                  {currentTrack.title}
                </p>
                <p className="text-xs text-purple-200/70 truncate">{currentTrack.artistName}</p>
              </div>
            </button>
            <button
              onClick={onToggleLike}
              aria-label={isLiked ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className={`hidden sm:flex w-9 h-9 items-center justify-center rounded-full border-2 transition-all cursor-pointer shrink-0 ${
                isLiked
                  ? 'border-[#1DB954]/70 bg-[#1DB954]/15 text-[#1DB954]'
                  : 'border-[#322658] text-purple-200/75 hover:text-white hover:border-white/40'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#1DB954]' : ''}`} />
            </button>
            <button
              onClick={onToggleDownload}
              aria-label={isDownloaded ? 'Supprimer du mode hors ligne' : 'Télécharger dans Sonora'}
              title={
                isDownloaded
                  ? 'Disponible hors ligne dans Sonora (privé)'
                  : 'Télécharger dans Sonora uniquement'
              }
              className={`hidden xl:flex w-9 h-9 items-center justify-center rounded-full border-2 transition-all cursor-pointer shrink-0 ${
                isDownloaded
                  ? 'border-[#1DB954]/70 bg-[#1DB954]/15 text-[#1DB954]'
                  : 'border-[#322658] text-purple-200/75 hover:text-white hover:border-white/40'
              }`}
            >
              {isDownloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            </button>
          </>
        ) : (
          <p className="text-xs font-semibold text-purple-200/55">Sélectionnez un titre pour lancer la lecture</p>
        )}
      </div>

      {/* Center: playback controls + violet timeline */}
      <div className="flex flex-col items-center gap-1.5 flex-1 max-w-[620px]">
        <div className="flex items-center gap-3 md:gap-5">
          <button
            onClick={onToggleShuffle}
            aria-label="Lecture aléatoire"
            className={`hidden sm:flex w-9 h-9 items-center justify-center rounded-full border transition-all cursor-pointer ${
              shuffle
                ? 'border-[#A855F7]/70 bg-[#8B2DF5]/20 text-[#C084FC]'
                : 'border-transparent text-purple-200/65 hover:text-white hover:bg-white/10'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>
          <button
            onClick={onPrev}
            aria-label="Titre précédent"
            className="w-10 h-10 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 border border-[#322658] transition-all cursor-pointer"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>
          <button
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Lecture'}
            className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#1DB954] hover:bg-[#1ed760] border-2 border-[#86efac]/70 shadow-[0_0_26px_rgba(29,185,84,0.5)] hover:scale-105 active:scale-95 text-black flex items-center justify-center transition-all cursor-pointer shrink-0"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 md:w-6 md:h-6 fill-black" />
            ) : (
              <Play className="w-5 h-5 md:w-6 md:h-6 fill-black ml-0.5" />
            )}
          </button>
          <button
            onClick={onNext}
            aria-label="Titre suivant"
            className="w-10 h-10 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 border border-[#322658] transition-all cursor-pointer"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>
          <button
            onClick={onCycleRepeat}
            aria-label="Répétition"
            className={`hidden sm:flex cursor-pointer transition-colors ${
              repeatMode !== 'off' ? 'text-[#A855F7]' : 'text-purple-200/60 hover:text-white'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-4 h-4" />
            ) : (
              <Repeat className="w-4 h-4" />
            )}
          </button>
        </div>

        <div className="w-full flex items-center gap-2.5 group">
          <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-purple-200/60 w-9 text-right">
            {formatDuration(progressSec)}
          </span>
          <div className="relative flex-1 flex items-center h-4">
            <div className="w-full h-1.5 bg-[#2A2048] rounded-full overflow-hidden pointer-events-none">
              <div
                className="h-full bg-gradient-to-r from-[#8B2DF5] via-[#C026D3] to-[#FF007A] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={safeDuration}
              value={Math.min(progressSec, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Progression de la lecture"
              className="sonora-slider absolute inset-0 w-full"
            />
          </div>
          <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-purple-200/60 w-9">
            {formatDuration(safeDuration)}
          </span>
        </div>
      </div>

      {/* Right: quality, full player, lyrics, queue, volume */}
      <div className="hidden md:flex items-center justify-end gap-2.5 w-[30%] max-w-[340px]">
        <span className="text-[11px] text-purple-200/45 whitespace-nowrap shrink-0">
          {audioQuality}
        </span>
        <button
          onClick={onOpenFullPlayer}
          title="Lecteur plein écran"
          disabled={!currentTrack}
          className="p-1.5 rounded-md text-purple-200/60 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => onToggleDrawer('lyrics')}
          title="Paroles synchronisées"
          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
            drawerTab === 'lyrics' ? 'text-[#A855F7]' : 'text-purple-200/60 hover:text-white'
          }`}
        >
          <Mic2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => onToggleDrawer('queue')}
          title="File d’attente"
          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
            drawerTab === 'queue' ? 'text-[#A855F7]' : 'text-purple-200/60 hover:text-white'
          }`}
        >
          <ListMusic className="w-4 h-4" />
        </button>
        <button
          onClick={onToggleMute}
          aria-label={muted ? 'Activer le son' : 'Couper le son'}
          className="text-purple-200/60 hover:text-white transition-colors cursor-pointer"
        >
          {muted || volume === 0 ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>
        <div className="relative w-24 flex items-center h-4 group">
          <div className="w-full h-1.5 bg-[#2A2048] rounded-full overflow-hidden pointer-events-none">
            <div
              className="h-full bg-[#A855F7] transition-colors"
              style={{ width: `${volPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={muted ? 0 : volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Volume"
            className="sonora-slider absolute inset-0 w-full"
          />
        </div>
      </div>
    </footer>
  );
};
