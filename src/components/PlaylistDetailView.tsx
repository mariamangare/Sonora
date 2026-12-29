import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Download,
  HardDrive,
  Heart,
  Music,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { PaymentConfig, Playlist, Track } from '../types';
import { formatDuration } from '../utils/audioEngine';
import { formatBytes, formatMoney, OfflineStorageStats } from '../utils/mediaStorage';
import { CoverArt } from './CoverArt';

export type SpecialLibraryView = 'liked' | 'downloaded' | 'recent' | 'purchases' | 'my_music' | null;

interface PlaylistDetailViewProps {
  playlist: Playlist | null;
  specialView?: SpecialLibraryView;
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: string[];
  downloadedTrackIds: string[];
  purchasedTrackIds: string[];
  paymentConfig?: PaymentConfig;
  hasOfflineSubRight?: boolean;
  storageStats?: OfflineStorageStats;
  downloadQueuePaused?: boolean;
  downloadErrors?: Record<string, string>;
  activeDownloadCount?: number;
  canEdit: boolean;
  onBack: () => void;
  onPlayTrack: (track: Track, list?: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onToggleDownload: (track: Track) => void;
  onDownloadAll: (tracks: Track[]) => void;
  onBuyTrack?: (track: Track) => void;
  onTogglePauseDownloads?: () => void;
  onRetryDownload?: (track: Track) => void;
  onSyncOfflineLibrary?: () => void;
  onClearAllDownloads?: () => void;
  onRemoveTrack?: (trackId: string) => void;
}

export const PlaylistDetailView: React.FC<PlaylistDetailViewProps> = ({
  playlist,
  specialView,
  tracks,
  currentTrack,
  isPlaying,
  likedTrackIds,
  downloadedTrackIds,
  purchasedTrackIds,
  paymentConfig,
  hasOfflineSubRight = false,
  storageStats,
  downloadQueuePaused = false,
  downloadErrors = {},
  activeDownloadCount = 0,
  canEdit,
  onBack,
  onPlayTrack,
  onToggleLike,
  onToggleDownload,
  onDownloadAll,
  onBuyTrack,
  onTogglePauseDownloads,
  onRetryDownload,
  onSyncOfflineLibrary,
  onClearAllDownloads,
  onRemoveTrack,
}) => {
  const title =
    specialView === 'liked'
      ? 'Mes favoris'
      : specialView === 'downloaded'
        ? 'Mes téléchargements'
        : specialView === 'recent'
          ? 'Récemment écoutés'
          : specialView === 'purchases'
            ? 'Mes achats individuels'
            : specialView === 'my_music'
              ? 'Ma musique'
              : playlist?.title || 'Playlist';

  const description =
    specialView === 'liked'
      ? 'Tous les morceaux que vous avez aimés sur Sonora.'
      : specialView === 'downloaded'
        ? 'Lecture hors ligne interne à Sonora. Les titres liés à un abonnement dépendent de sa validité ; les achats individuels restent récupérables sans repayer.'
        : specialView === 'recent'
          ? 'Historique de vos dernières écoutes.'
          : specialView === 'purchases'
            ? 'Chansons achetées à l’unité avec paiement validé. Re-téléchargeables à tout moment sans payer une deuxième fois.'
            : specialView === 'my_music'
              ? 'Titres que vous avez publiés sur la plateforme Sonora.'
              : playlist?.description || 'Collection personnalisée Sonora.';

  const totalSec = tracks.reduce((acc, t) => acc + t.durationSec, 0);
  const usedPct =
    storageStats && storageStats.quotaBytes > 0
      ? Math.min(100, Math.max(2, (storageStats.usedBytes / storageStats.quotaBytes) * 100))
      : 0;
  const errorEntries = Object.entries(downloadErrors);

  return (
    <div className="space-y-7 pb-12 max-w-4xl mx-auto">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-purple-200/70 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Retour
      </button>

      {/* Centered glowing cover hero */}
      <div className="flex flex-col items-center text-center gap-4 pb-6 border-b border-[#241B40]">
        <div className="relative">
          {specialView === 'liked' ? (
            <div className="w-44 h-44 rounded-3xl bg-gradient-to-br from-[#8B2DF5] to-[#C026D3] flex items-center justify-center shadow-[0_20px_50px_rgba(139,45,245,0.45)]">
              <Heart className="w-20 h-20 text-white fill-white" />
            </div>
          ) : specialView === 'downloaded' ? (
            <div className="w-44 h-44 rounded-3xl bg-gradient-to-br from-[#1DB954] to-[#0D9488] flex items-center justify-center shadow-[0_20px_50px_rgba(29,185,84,0.35)]">
              <Download className="w-20 h-20 text-white" />
            </div>
          ) : specialView === 'purchases' ? (
            <div className="w-44 h-44 rounded-3xl bg-gradient-to-br from-[#FFB800] to-[#F97316] flex items-center justify-center shadow-[0_20px_50px_rgba(255,184,0,0.35)]">
              <ShoppingBag className="w-20 h-20 text-black" />
            </div>
          ) : specialView === 'my_music' ? (
            <div className="w-44 h-44 rounded-3xl bg-gradient-to-br from-[#6366F1] to-[#8B2DF5] flex items-center justify-center shadow-[0_20px_50px_rgba(99,102,241,0.35)]">
              <Music className="w-20 h-20 text-white" />
            </div>
          ) : specialView === 'recent' ? (
            <div className="w-44 h-44 rounded-3xl bg-gradient-to-br from-[#2563EB] to-[#06B6D4] flex items-center justify-center shadow-[0_20px_50px_rgba(37,99,235,0.35)]">
              <Clock className="w-20 h-20 text-white" />
            </div>
          ) : (
            <CoverArt
              src={tracks[0]?.coverPreview || tracks[0]?.coverUrl}
              alt={title}
              theme={playlist?.coverTheme || 'emerald'}
              title={title}
              className="w-44 h-44 shadow-[0_20px_50px_rgba(139,45,245,0.35)]"
              rounded="rounded-3xl"
            />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-3xl md:text-4xl font-display font-extrabold text-white">
            {title}
          </h1>
          <p className="text-xs text-purple-200/60 tabular-nums">
            Sonora · {tracks.length} titre{tracks.length > 1 ? 's' : ''} ·{' '}
            {Math.max(1, Math.round(totalSec / 60))} min
          </p>
          <p className="text-sm text-purple-100/75 max-w-xl mx-auto">{description}</p>
        </div>

        {tracks.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              onClick={() => onPlayTrack(tracks[0], tracks)}
              className="btn-spotify px-8 py-3 text-sm shadow-[0_0_24px_rgba(29,185,84,0.35)] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-black" />
              Écouter gratuitement
            </button>
            <button
              onClick={() => onDownloadAll(tracks)}
              title="Tout télécharger hors ligne dans Sonora"
              className="w-11 h-11 rounded-full bg-[#1C1433] hover:bg-[#2A1F4B] border border-[#2C2050] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Offline Download Manager Dashboard */}
      {specialView === 'downloaded' && (
        <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-[#1DB954]" />
              <div>
                <h2 className="text-sm font-bold text-white">Gestionnaire hors connexion</h2>
                <p className="text-xs text-purple-200/60">
                  Stockage utilisé :{' '}
                  <strong className="text-white">
                    {formatBytes(storageStats?.usedBytes || 0)}
                  </strong>{' '}
                  / {formatBytes(storageStats?.quotaBytes || 100 * 1024 * 1024)} ·{' '}
                  {storageStats?.count || tracks.length} fichier(s)
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onTogglePauseDownloads && (
                <button
                  onClick={onTogglePauseDownloads}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1433] hover:bg-[#2A1F4B] border border-[#2C2050] text-xs font-semibold text-white cursor-pointer"
                >
                  {downloadQueuePaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {downloadQueuePaused ? 'Reprendre file' : 'Pause file'}
                </button>
              )}
              {onSyncOfflineLibrary && (
                <button
                  onClick={onSyncOfflineLibrary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1433] hover:bg-[#2A1F4B] border border-[#2C2050] text-xs font-semibold text-[#A855F7] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Synchroniser
                </button>
              )}
              {onClearAllDownloads && tracks.length > 0 && (
                <button
                  onClick={onClearAllDownloads}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-semibold text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Tout vider
                </button>
              )}
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-[#0D081C] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#1DB954] to-[#06B6D4] transition-all"
              style={{ width: `${usedPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-purple-200/75">
              <ShieldCheck className="w-4 h-4 text-[#1DB954]" />
              Droits hors-ligne abonnement :{' '}
              <strong className={hasOfflineSubRight ? 'text-[#1DB954]' : 'text-amber-300'}>
                {hasOfflineSubRight ? 'Actifs' : 'Achats individuels / aperçu local'}
              </strong>
            </span>
            {activeDownloadCount > 0 && (
              <span className="text-[#A855F7] font-semibold">
                {activeDownloadCount} téléchargement(s) en cours…
              </span>
            )}
          </div>

          {errorEntries.length > 0 && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 space-y-2">
              {errorEntries.map(([tid, msg]) => {
                const tr = tracks.find((t) => t.id === tid);
                return (
                  <div key={tid} className="flex items-center justify-between gap-2 text-xs text-rose-200">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {tr ? `${tr.title} : ` : ''}
                      {msg}
                    </span>
                    {tr && onRetryDownload && (
                      <button
                        onClick={() => onRetryDownload(tr)}
                        className="font-bold underline shrink-0 cursor-pointer"
                      >
                        Réessayer
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tracks.length === 0 ? (
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-10 text-center">
          <p className="text-sm text-purple-200/60">
            {specialView === 'downloaded'
              ? 'Aucun titre téléchargé hors ligne pour le moment. Appuyez sur l’icône Télécharger à côté d’une chanson.'
              : specialView === 'purchases'
                ? 'Vous n’avez encore acheté aucune chanson à l’unité.'
                : specialView === 'my_music'
                  ? 'Vous n’avez encore publié aucune chanson.'
                  : specialView === 'recent'
                    ? 'Votre historique d’écoute est encore vide.'
                    : 'Cette collection est vide pour le moment.'}
          </p>
        </div>
      ) : (
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl overflow-hidden">
          {tracks.map((track, idx) => {
            const active = currentTrack?.id === track.id;
            const liked = likedTrackIds.includes(track.id);
            const dl = downloadedTrackIds.includes(track.id);
            const purchased = purchasedTrackIds.includes(track.id);
            const canBuy =
              !purchased &&
              onBuyTrack &&
              track.forSale &&
              track.price &&
              track.price > 0;

            return (
              <div
                key={track.id}
                onClick={() => onPlayTrack(track, tracks)}
                className="group grid grid-cols-[36px_1fr_auto_auto] gap-3 items-center px-4 py-3 hover:bg-[#1E1638] transition-colors cursor-pointer border-b last:border-b-0 border-[#241B40]/70"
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
                    className="w-11 h-11 shrink-0"
                    rounded="rounded-xl"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className={`text-sm font-bold truncate ${active ? 'text-[#A855F7]' : 'text-white'}`}>
                        {track.title}
                      </p>
                      {purchased ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold shrink-0">
                          Achat définitif
                        </span>
                      ) : specialView === 'downloaded' ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#1DB954]/15 text-[#1DB954] text-[10px] font-bold shrink-0">
                          Abonnement
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-purple-200/55 truncate">{track.artistName}</p>
                  </div>
                </div>
                <div
                  className="flex items-center gap-1 justify-end"
                  onClick={(e) => e.stopPropagation()}
                >
                  {canBuy && paymentConfig && (
                    <button
                      onClick={() => onBuyTrack(track)}
                      className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-300 text-[11px] font-bold cursor-pointer"
                    >
                      <ShoppingBag className="w-3 h-3" />
                      {formatMoney(track.price || 0, paymentConfig.currencySymbol)}
                    </button>
                  )}
                  <button
                    onClick={() => onToggleLike(track.id)}
                    className={`p-1.5 cursor-pointer ${
                      liked ? 'text-[#1DB954]' : 'text-purple-200/50 hover:text-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-[#1DB954]' : ''}`} />
                  </button>
                  <button
                    onClick={() => onToggleDownload(track)}
                    title={
                      purchased
                        ? 'Re-télécharger (achat définitif)'
                        : 'Télécharger / supprimer hors ligne'
                    }
                    className={`p-1.5 cursor-pointer ${
                      dl ? 'text-[#1DB954]' : 'text-purple-200/50 hover:text-white'
                    }`}
                  >
                    {dl ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                  </button>
                  {canEdit && onRemoveTrack && (
                    <button
                      onClick={() => onRemoveTrack(track.id)}
                      title="Retirer"
                      className="p-1.5 text-purple-200/45 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-mono tabular-nums text-purple-200/55 text-right w-11">
                  {formatDuration(track.durationSec)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
