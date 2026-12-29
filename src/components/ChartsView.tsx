import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Info,
  Pause,
  Play,
  Square,
  Trophy,
  Volume2,
} from 'lucide-react';
import { MusicChart, Track } from '../types';
import { CoverArt } from './CoverArt';

interface ChartsViewProps {
  charts: MusicChart[];
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, list?: Track[]) => void;
  isAdmin?: boolean;
  onRenewDailyWeekly?: () => Promise<void>;
}

interface VoiceOption {
  id: string;
  voice: SpeechSynthesisVoice;
}

const buildVoiceOptions = (list: SpeechSynthesisVoice[]): VoiceOption[] => {
  const seen = new Map<string, number>();
  return list.map((voice) => {
    const base = `${voice.voiceURI}|${voice.lang}|${voice.name}`;
    const count = (seen.get(base) || 0) + 1;
    seen.set(base, count);
    return {
      id: count === 1 ? base : `${base}#${count}`,
      voice,
    };
  });
};

export const ChartsView: React.FC<ChartsViewProps> = ({
  charts,
  tracks,
  currentTrack,
  isPlaying,
  onPlayTrack,
  isAdmin = false,
  onRenewDailyWeekly,
}) => {
  const [selectedChartId, setSelectedChartId] = useState(charts[0]?.id || 'chart_top_jour');
  const [expandedRank, setExpandedRank] = useState<number | null>(1);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [renewing, setRenewing] = useState(false);

  const activeChart = charts.find((c) => c.id === selectedChartId) || charts[0] || null;

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const options = buildVoiceOptions(window.speechSynthesis.getVoices());
      setVoices(options);
      if (options.length > 0) {
        setSelectedVoiceId((prev) => {
          if (prev && options.some((opt) => opt.id === prev)) return prev;
          const fr = options.find((opt) => opt.voice.lang.toLowerCase().startsWith('fr')) || options[0];
          return fr.id;
        });
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleSpeakAnnouncement = () => {
    if (!activeChart || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text =
      activeChart.voiceAnnouncement ||
      activeChart.editorialSummary ||
      `Voici le classement ${activeChart.chartTitle}.`;
    const utter = new SpeechSynthesisUtterance(text);
    const chosen = voices.find((opt) => opt.id === selectedVoiceId)?.voice;
    if (chosen) utter.voice = chosen;
    utter.rate = 1.02;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  if (!activeChart) {
    return (
      <div className="py-16 text-center text-sm text-purple-200/60">
        Aucun classement musical publié pour le moment.
      </div>
    );
  }

  const rankedTracks = activeChart.entries
    .map((entry) => ({
      entry,
      track: tracks.find((t) => t.id === entry.trackId),
    }))
    .filter((item): item is { entry: typeof item.entry; track: Track } => Boolean(item.track));

  const winner =
    tracks.find((t) => t.id === activeChart.winnerTrackId) || rankedTracks[0]?.track || null;

  return (
    <div className="space-y-8 pb-12 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-black uppercase tracking-wider text-[#1DB954]">
            Top du Jour &amp; Top de la Semaine · Renouvellement automatique quotidien
          </p>
        </div>
        {isAdmin && onRenewDailyWeekly && (
          <button
            type="button"
            disabled={renewing}
            onClick={async () => {
              setRenewing(true);
              try {
                await onRenewDailyWeekly();
              } finally {
                setRenewing(false);
              }
            }}
            className="btn-spotify !min-h-[42px] !px-5 !text-xs"
          >
            {renewing ? 'Renouvellement…' : 'Renouveler Top Jour & Semaine'}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#FFB800] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" />
            Classements IA expliqués · Renouvellement automatique
          </p>
          <h1 className="text-2xl md:text-4xl font-display font-extrabold text-white mt-0.5">
            {activeChart.chartTitle}
          </h1>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {charts.map((ch) => (
            <button
              key={ch.id}
              onClick={() => {
                window.speechSynthesis?.cancel();
                setSpeaking(false);
                setSelectedChartId(ch.id);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                activeChart.id === ch.id
                  ? 'bg-[#8B2DF5] text-white'
                  : 'bg-[#17112B] text-purple-100/75 hover:bg-[#241B40]'
              }`}
            >
              {ch.category}
            </button>
          ))}
        </div>
      </div>

      {/* #1 Winner Spotlight Banner */}
      {winner && (
        <section className="relative rounded-3xl overflow-hidden border border-[#8B2DF5]/50 bg-gradient-to-r from-[#2D105B] via-[#170F2E] to-[#130E24] p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center gap-6 shadow-[0_20px_50px_rgba(139,45,245,0.22)]">
          <div className="relative shrink-0">
            <CoverArt
              src={winner.coverPreview || winner.coverUrl}
              alt={winner.title}
              theme={winner.coverTheme}
              title={winner.title}
              className="w-36 h-36 md:w-44 md:h-44"
              rounded="rounded-2xl"
            />
            <span className="absolute -top-2 -left-2 w-10 h-10 rounded-full bg-[#FFB800] text-[#090612] font-extrabold font-mono text-base flex items-center justify-center shadow-lg">
              #1
            </span>
          </div>
          <div className="space-y-3 flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFB800]">
              <Crown className="w-4 h-4 fill-[#FFB800]" />
              <span>Vainqueur officiel · {activeChart.category}</span>
            </div>
            <h2 className="text-2xl md:text-4xl font-display font-extrabold text-white truncate">
              {winner.title}
            </h2>
            <p className="text-sm font-medium text-purple-100/80">
              {winner.artistName} · {new Intl.NumberFormat('fr-FR').format(winner.playsCount)} écoutes
            </p>
            <p className="text-xs md:text-sm text-purple-200/75 max-w-2xl leading-relaxed">
              {activeChart.winnerReason || activeChart.editorialSummary}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onPlayTrack(winner, rankedTracks.map((r) => r.track))}
                className="btn-spotify px-5 py-2.5 text-sm"
              >
                {currentTrack?.id === winner.id && isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-black" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-black" />
                    Écouter le #1
                  </>
                )}
              </button>

              <button
                onClick={handleSpeakAnnouncement}
                className="btn-studio px-4 py-2.5 text-xs"
              >
                {speaking ? (
                  <>
                    <Square className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                    Arrêter la voix
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#A855F7]" />
                    Annonce vocale
                  </>
                )}
              </button>

              {voices.length > 0 && (
                <select
                  value={selectedVoiceId}
                  onChange={(e) => setSelectedVoiceId(e.target.value)}
                  aria-label="Choisir la voix d’annonce"
                  className="px-3 py-2 rounded-full bg-[#0D0819] border border-[#2C2050] text-xs text-purple-100 max-w-[200px]"
                >
                  {voices.map(({ id, voice }) => (
                    <option key={id} value={id}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Editorial summary + transparent ranking formula note */}
      <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#A855F7] shrink-0 mt-0.5" />
        <p className="text-xs md:text-sm text-purple-100/75 leading-relaxed">
          {activeChart.editorialSummary ||
            'Chaque position est calculée à partir des écoutes réelles, des favoris et du taux de rétention d’écoute. Cliquez sur un titre du classement pour afficher l’explication détaillée de sa position.'}
        </p>
      </div>

      {/* Detailed Explained Ranking Table */}
      <section className="bg-[#130E24] border border-[#241B40] rounded-2xl overflow-hidden">
        <div className="grid grid-cols-[50px_1fr_64px_68px_36px] sm:grid-cols-[60px_1fr_76px_76px_80px_36px] gap-2.5 px-4 py-3 text-xs font-semibold text-purple-200/50 border-b border-[#241B40]">
          <span className="text-center">Rang</span>
          <span>Titre & justification IA</span>
          <span className="text-center">Évol.</span>
          <span className="text-right">Score</span>
          <span className="hidden sm:block text-right">Écoutes</span>
          <span />
        </div>

        {rankedTracks.map(({ entry, track }) => {
          const active = currentTrack?.id === track.id;
          const isOpen = expandedRank === entry.rank;
          const movColor = entry.movement.startsWith('+')
            ? 'text-[#1DB954]'
            : entry.movement.startsWith('-')
              ? 'text-rose-400'
              : entry.movement === 'NEW'
                ? 'text-[#FFB800]'
                : 'text-purple-200/45';

          const explanation =
            entry.detailedReason ||
            `${entry.rank}${entry.rank === 1 ? 'er' : 'e'} place (${Math.round(entry.score)}/100) grâce à ${new Intl.NumberFormat('fr-FR').format(track.playsCount)} écoutes, ${new Intl.NumberFormat('fr-FR').format(track.likesCount)} favoris et ${track.retentionPct ?? 75} % de rétention. ${entry.comment}`;

          return (
            <div key={`${activeChart.id}_${track.id}`} className="border-b last:border-b-0 border-[#241B40]/70">
              <div
                onClick={() => onPlayTrack(track, rankedTracks.map((r) => r.track))}
                className="group grid grid-cols-[50px_1fr_64px_68px_36px] sm:grid-cols-[60px_1fr_76px_76px_80px_36px] gap-2.5 items-center px-4 py-3.5 hover:bg-[#1E1638] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-center font-mono font-extrabold text-lg tabular-nums">
                  {entry.rank === 1 ? (
                    <Trophy className="w-5 h-5 text-[#FFB800]" />
                  ) : (
                    <span className={active ? 'text-[#A855F7]' : 'text-white'}>
                      {String(entry.rank).padStart(2, '0')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 min-w-0">
                  <CoverArt
                    src={track.coverPreview || track.coverUrl}
                    alt={track.title}
                    theme={track.coverTheme}
                    className="w-11 h-11 shrink-0"
                    rounded="rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className={`text-sm font-bold truncate ${active ? 'text-[#A855F7]' : 'text-white'}`}>
                      {track.title}
                    </p>
                    <p className="text-xs text-purple-200/55 truncate">
                      {track.artistName} · {entry.comment}
                    </p>
                  </div>
                </div>
                <span className={`text-center font-mono font-bold text-xs ${movColor}`}>
                  {entry.movement}
                </span>
                <span className="text-right font-mono font-bold text-sm tabular-nums text-white">
                  {Math.round(entry.score)}/100
                </span>
                <span className="hidden sm:block text-right font-mono text-xs tabular-nums text-purple-200/60">
                  {new Intl.NumberFormat('fr-FR', { notation: 'compact' }).format(track.playsCount)}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedRank(isOpen ? null : entry.rank);
                  }}
                  aria-label="Afficher l’explication détaillée"
                  className="p-1 text-purple-200/60 hover:text-white cursor-pointer flex justify-center"
                >
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
              {isOpen && (
                <div className="px-4 sm:px-16 pb-4 pt-1 bg-[#0E091C] text-xs text-purple-100/80 leading-relaxed">
                  <span className="font-bold text-[#A855F7]">Pourquoi cette place ? </span>
                  {explanation}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
