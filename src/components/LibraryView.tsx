import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Disc3,
  Download,
  Heart,
  Music,
  Plus,
  Settings,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Playlist, Track } from '../types';
import { CoverArt } from './CoverArt';

interface LibraryViewProps {
  playlists: Playlist[];
  tracks: Track[];
  likedCount: number;
  downloadedCount: number;
  purchasedCount: number;
  myMusicCount: number;
  recentCount: number;
  currentUid?: string;
  onOpenPlaylist: (id: string) => void;
  onOpenAlbum: (albumName: string) => void;
  onCreatePlaylist: () => void;
  onDeletePlaylist: (playlistId: string) => void;
  onOpenSettings: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  playlists,
  tracks,
  likedCount,
  downloadedCount,
  purchasedCount,
  myMusicCount,
  recentCount,
  currentUid,
  onOpenPlaylist,
  onOpenAlbum,
  onCreatePlaylist,
  onDeletePlaylist,
  onOpenSettings,
}) => {
  const [filter, setFilter] = useState<
    'tout' | 'ma_musique' | 'favoris' | 'telecharges' | 'achats' | 'albums' | 'playlists'
  >('tout');

  const albums = useMemo(() => {
    const map = new Map<string, { name: string; artistName: string; count: number; cover?: string; theme?: string }>();
    tracks.forEach((t) => {
      const key = (t.album || '').trim();
      if (!key || key.toLowerCase() === 'single') return;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          name: key,
          artistName: t.artistName,
          count: 1,
          cover: t.coverPreview || t.coverUrl,
          theme: t.coverTheme,
        });
      }
    });
    return Array.from(map.values());
  }, [tracks]);

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl md:text-3xl font-display font-extrabold text-white">
          Ma bibliothèque
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={onCreatePlaylist}
            className="btn-violet px-4 py-2 text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nouvelle playlist
          </button>
          <button
            onClick={onOpenSettings}
            aria-label="Paramètres"
            className="w-9 h-9 rounded-full bg-[#19122E] hover:bg-[#251C45] border border-[#2C2050] text-white flex items-center justify-center cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter pills covering all 7 required library sections */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'tout', label: 'Tout' },
            { id: 'ma_musique', label: 'Ma musique' },
            { id: 'favoris', label: 'Favoris' },
            { id: 'playlists', label: 'Playlists' },
            { id: 'albums', label: 'Albums' },
            { id: 'telecharges', label: 'Téléchargés' },
            { id: 'achats', label: 'Mes achats' },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            onClick={() => setFilter(pill.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === pill.id
                ? 'bg-[#8B2DF5] text-white shadow-[0_0_16px_rgba(139,45,245,0.4)]'
                : 'bg-[#17112B] text-purple-100/75 hover:bg-[#241B40]'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Quick library navigation cards */}
      <div className="space-y-3">
        {(filter === 'tout' || filter === 'ma_musique') && (
          <button
            onClick={() => onOpenPlaylist('my_music')}
            className="w-full flex items-center gap-4 p-3.5 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer text-left"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#6366F1] to-[#8B2DF5] flex items-center justify-center shrink-0">
              <Music className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-bold text-white">Ma musique</p>
              <p className="text-xs text-purple-200/60 tabular-nums">
                ({myMusicCount} titres publiés par votre compte)
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-200/45 shrink-0" />
          </button>
        )}

        {(filter === 'tout' || filter === 'favoris') && (
          <button
            onClick={() => onOpenPlaylist('liked')}
            className="w-full flex items-center gap-4 p-3.5 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer text-left"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#8B2DF5] to-[#C026D3] flex items-center justify-center shrink-0">
              <Heart className="w-6 h-6 text-white fill-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-bold text-white">Mes favoris</p>
              <p className="text-xs text-purple-200/60 tabular-nums">({likedCount} titres)</p>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-200/45 shrink-0" />
          </button>
        )}

        {(filter === 'tout' || filter === 'telecharges') && (
          <button
            onClick={() => onOpenPlaylist('downloaded')}
            className="w-full flex items-center gap-4 p-3.5 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer text-left"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1DB954] to-[#0D9488] flex items-center justify-center shrink-0">
              <Download className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-bold text-white">Mes téléchargements</p>
              <p className="text-xs text-purple-200/60 tabular-nums">
                ({downloadedCount} titres · Lecture hors ligne interne, gestion stockage & droits)
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-200/45 shrink-0" />
          </button>
        )}

        {(filter === 'tout' || filter === 'achats') && (
          <button
            onClick={() => onOpenPlaylist('purchases')}
            className="w-full flex items-center gap-4 p-3.5 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer text-left"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FFB800] to-[#F97316] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-6 h-6 text-black" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-bold text-white">Mes achats individuels</p>
              <p className="text-xs text-purple-200/60 tabular-nums">
                ({purchasedCount} titre{purchasedCount > 1 ? 's' : ''} · Re-téléchargeables sans repayer)
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-200/45 shrink-0" />
          </button>
        )}

        {filter === 'tout' && (
          <button
            onClick={() => onOpenPlaylist('recent')}
            className="w-full flex items-center gap-4 p-3.5 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer text-left"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#06B6D4] flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-bold text-white">Récemment écoutés</p>
              <p className="text-xs text-purple-200/60 tabular-nums">({recentCount} titres)</p>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-200/45 shrink-0" />
          </button>
        )}
      </div>

      {/* Mes albums */}
      {(filter === 'tout' || filter === 'albums') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold text-white flex items-center gap-2">
              <Disc3 className="w-5 h-5 text-[#A855F7]" />
              Mes albums ({albums.length})
            </h2>
          </div>
          {albums.length === 0 ? (
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-6 text-xs text-purple-200/60">
              Aucun album enregistré dans le catalogue pour le moment.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {albums.map((alb) => (
                <button
                  key={alb.name}
                  onClick={() => onOpenAlbum(alb.name)}
                  className="text-left p-3 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer space-y-2.5"
                >
                  <CoverArt
                    src={alb.cover}
                    alt={alb.name}
                    theme={alb.theme}
                    title={alb.name}
                    className="w-full aspect-square"
                    rounded="rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{alb.name}</p>
                    <p className="text-xs text-purple-200/55 truncate">
                      {alb.artistName} · {alb.count} titre{alb.count > 1 ? 's' : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Mes playlists */}
      {(filter === 'tout' || filter === 'playlists') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold text-white">Mes playlists</h2>
            <button
              onClick={onCreatePlaylist}
              className="text-xs font-semibold text-[#A855F7] hover:underline cursor-pointer"
            >
              + Créer
            </button>
          </div>
          <div className="space-y-2.5">
            {playlists.map((pl) => {
              const firstTrack = tracks.find((t) => pl.trackIds.includes(t.id));
              const canDelete = currentUid && pl.ownerUid === currentUid;
              return (
                <div
                  key={pl.id}
                  onClick={() => onOpenPlaylist(pl.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && onOpenPlaylist(pl.id)}
                  className="flex items-center gap-3.5 p-2.5 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer"
                >
                  <CoverArt
                    src={firstTrack?.coverPreview || firstTrack?.coverUrl}
                    alt={pl.title}
                    theme={pl.coverTheme}
                    title={pl.title}
                    className="w-14 h-14 shrink-0"
                    rounded="rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white truncate">{pl.title}</p>
                    <p className="text-xs text-purple-200/55 mt-0.5 tabular-nums">
                      ({pl.trackIds.length} titres) · {pl.ownerName || 'Moi'}
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePlaylist(pl.id);
                      }}
                      title="Supprimer la playlist"
                      className="p-2 text-purple-200/45 hover:text-rose-400 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
