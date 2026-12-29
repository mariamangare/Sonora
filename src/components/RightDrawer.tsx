import React from 'react';
import { X, Play } from 'lucide-react';
import { Track } from '../types';
import { STUDIO_LYRICS_BY_PRESET } from '../data/seedData';
import { formatDuration } from '../utils/audioEngine';
import { CoverArt } from './CoverArt';

interface RightDrawerProps {
  tab: 'lyrics' | 'queue';
  currentTrack: Track | null;
  queue: Track[];
  progressSec: number;
  durationSec: number;
  onSelectTrack: (track: Track) => void;
  onSwitchTab: (tab: 'lyrics' | 'queue') => void;
  onClose: () => void;
}

export const RightDrawer: React.FC<RightDrawerProps> = ({
  tab,
  currentTrack,
  queue,
  progressSec,
  durationSec,
  onSelectTrack,
  onSwitchTab,
  onClose,
}) => {
  const customLines = currentTrack?.lyrics
    ? currentTrack.lyrics
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
    : [];
  const lyrics =
    customLines.length > 0
      ? customLines
      : currentTrack
        ? STUDIO_LYRICS_BY_PRESET[currentTrack.synthPreset] || STUDIO_LYRICS_BY_PRESET.afrobeats
        : [];
  const activeLineIdx =
    durationSec > 0 && lyrics.length > 0
      ? Math.min(lyrics.length - 1, Math.floor((progressSec / durationSec) * lyrics.length))
      : 0;

  return (
    <aside className="hidden xl:flex flex-col w-[320px] shrink-0 bg-[#121212] rounded-xl border border-zinc-800/80 m-2 ml-0 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/80">
        <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg">
          <button
            onClick={() => onSwitchTab('lyrics')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'lyrics' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Paroles
          </button>
          <button
            onClick={() => onSwitchTab('queue')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'queue' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            File d’attente
          </button>
        </div>
        <button
          onClick={onClose}
          aria-label="Fermer le panneau"
          className="text-zinc-400 hover:text-white p-1 rounded-md cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto sonora-scroll p-4">
        {tab === 'lyrics' ? (
          currentTrack ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3 pb-4 border-b border-zinc-800/70">
                <CoverArt
                  src={currentTrack.coverPreview || currentTrack.coverUrl}
                  alt={currentTrack.title}
                  theme={currentTrack.coverTheme}
                  className="w-12 h-12"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{currentTrack.title}</p>
                  <p className="text-xs text-zinc-400 truncate">{currentTrack.artistName}</p>
                </div>
              </div>
              <div className="space-y-4">
                {lyrics.map((line, idx) => (
                  <p
                    key={idx}
                    className={`text-lg font-display font-bold leading-snug transition-colors ${
                      idx === activeLineIdx
                        ? 'text-white'
                        : idx < activeLineIdx
                          ? 'text-zinc-500'
                          : 'text-zinc-400/70'
                    }`}
                  >
                    {line}
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Lancez un titre pour afficher les paroles.</p>
          )
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-500 mb-3">À suivre dans la file</p>
            {queue.map((trk) => {
              const active = currentTrack?.id === trk.id;
              return (
                <button
                  key={trk.id}
                  onClick={() => onSelectTrack(trk)}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors cursor-pointer group ${
                    active ? 'bg-zinc-800/90' : 'hover:bg-zinc-800/50'
                  }`}
                >
                  <div className="relative">
                    <CoverArt
                      src={trk.coverPreview || trk.coverUrl}
                      alt={trk.title}
                      theme={trk.coverTheme}
                      title={trk.title}
                      className="w-10 h-10"
                    />
                    <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 rounded-md flex items-center justify-center transition-opacity">
                      <Play className="w-4 h-4 text-white fill-white" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
                        active ? 'text-[#1db954]' : 'text-white'
                      }`}
                    >
                      {trk.title}
                    </p>
                    <p className="text-xs text-zinc-400 truncate">{trk.artistName}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-zinc-500">
                    {formatDuration(trk.durationSec)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
