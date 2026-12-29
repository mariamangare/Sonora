import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Crown,
  Disc3,
  Download,
  Flame,
  Globe,
  Headphones,
  Heart,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import { BROWSE_CATEGORIES } from '../data/seedData';
import { AdCampaign, ArtistProfile, Playlist, Track } from '../types';
import { formatDuration } from '../utils/audioEngine';
import { CoverArt } from './CoverArt';
import { SponsoredBannerSlot } from './SponsoredPlacements';

interface SearchViewProps {
  tracks: Track[];
  playlists: Playlist[];
  artists?: ArtistProfile[];
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: string[];
  downloadedTrackIds: string[];
  recentlyPlayedIds?: string[];
  onPlayTrack: (track: Track, list?: Track[]) => void;
  onOpenPlaylist: (playlistId: string) => void;
  onOpenAlbum?: (albumName: string) => void;
  onOpenArtistProfile?: (artist: ArtistProfile) => void;
  onOpenCharts: () => void;
  onToggleLike: (trackId: string) => void;
  onToggleDownload: (track: Track) => void;
  onAddToPlaylist: (trackId: string) => void;
  discoveryAdCampaigns?: AdCampaign[];
  onTrackAdEvent?: (
    campaign: AdCampaign,
    type: 'impression' | 'view' | 'complete' | 'click' | 'conversion',
    placement: string,
    watchSec?: number
  ) => void;
}

const TILE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Afrobeats: Music,
  'Hip-Hop': Mic,
  Pop: Star,
  'R&B': Heart,
  Kompa: Headphones,
  Acoustique: Flame,
  Électro: Globe,
  Podcast: Mic,
};

type SearchTab = 'tout' | 'chansons' | 'artistes' | 'albums' | 'playlists' | 'nouveautes' | 'populaires';

export const SearchView: React.FC<SearchViewProps> = ({
  tracks,
  playlists,
  artists = [],
  currentTrack,
  isPlaying,
  likedTrackIds,
  downloadedTrackIds,
  recentlyPlayedIds = [],
  onPlayTrack,
  onOpenPlaylist,
  onOpenAlbum,
  onOpenArtistProfile,
  onOpenCharts,
  onToggleLike,
  onToggleDownload,
  onAddToPlaylist,
  discoveryAdCampaigns = [],
  onTrackAdEvent,
}) => {
  const [query, setQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SearchTab>('tout');

  const q = query.trim().toLowerCase();

  // Real data albums derived strictly from real catalog tracks
  const albums = useMemo(() => {
    const map = new Map<string, { name: string; artistName: string; genre: string; count: number; plays: number; cover?: string; theme?: string }>();
    tracks.forEach((t) => {
      const name = (t.album || '').trim();
      if (!name) return;
      const existing = map.get(name);
      if (existing) {
        existing.count += 1;
        existing.plays += t.playsCount || 0;
      } else {
        map.set(name, {
          name,
          artistName: t.artistName,
          genre: t.genre || '',
          count: 1,
          plays: t.playsCount || 0,
          cover: t.coverPreview || t.coverUrl,
          theme: t.coverTheme,
        });
      }
    });
    return Array.from(map.values()).filter(
      (a) =>
        (!q || a.name.toLowerCase().includes(q) || a.artistName.toLowerCase().includes(q)) &&
        (!activeGenre || a.genre.toLowerCase().includes(activeGenre.toLowerCase()))
    );
  }, [tracks, q, activeGenre]);

  // Real data artists derived from default artists + tracks
  const mergedArtists = useMemo(() => {
    const map = new Map<string, ArtistProfile>();
    artists.forEach((a) => map.set(a.name.toLowerCase(), a));
    tracks.forEach((t) => {
      const key = t.artistName.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: t.artistId || `art_${key.replace(/[^a-z0-9]+/g, '_')}`,
          name: t.artistName,
          genre: t.genre || 'Musique',
          monthlyListeners: t.playsCount || 0,
          followers: t.likesCount || 0,
          coverTheme: t.coverTheme || 'violet',
          verified: false,
        });
      }
    });
    return Array.from(map.values()).filter(
      (a) =>
        (!q || a.name.toLowerCase().includes(q) || a.genre.toLowerCase().includes(q)) &&
        (!activeGenre || a.genre.toLowerCase().includes(activeGenre.toLowerCase()))
    );
  }, [artists, tracks, q, activeGenre]);

  const filteredPlaylists = useMemo(
    () =>
      playlists.filter(
        (p) => !q || p.title.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)
      ),
    [playlists, q]
  );

  const filteredTracks = useMemo(() => {
    const base = tracks.filter((t) => {
      const matchesQ =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artistName.toLowerCase().includes(q) ||
        (t.album || '').toLowerCase().includes(q) ||
        (t.genre || '').toLowerCase().includes(q);
      const matchesGenre =
        !activeGenre || (t.genre || '').toLowerCase().includes(activeGenre.toLowerCase());
      return matchesQ && matchesGenre;
    });
    if (activeTab === 'populaires') {
      return [...base].sort((a, b) => (b.playsCount || 0) - (a.playsCount || 0));
    }
    if (activeTab === 'nouveautes') {
      return [...base].reverse();
    }
    return base;
  }, [tracks, q, activeGenre, activeTab]);

  // Real data recommendations based on liked / recently played genres
  const recommendedTracks = useMemo(() => {
    const preferredGenres = new Set<string>();
    tracks.forEach((t) => {
      if ((likedTrackIds.includes(t.id) || recentlyPlayedIds.includes(t.id)) && t.genre) {
        preferredGenres.add(t.genre.toLowerCase());
      }
    });
    const candidates = tracks.filter(
      (t) =>
        !likedTrackIds.includes(t.id) &&
        (preferredGenres.size === 0 || preferredGenres.has((t.genre || '').toLowerCase()))
    );
    return [...(candidates.length > 0 ? candidates : tracks)]
      .sort((a, b) => (b.playsCount || 0) - (a.playsCount || 0))
      .slice(0, 4);
  }, [tracks, likedTrackIds, recentlyPlayedIds]);

  return (
    <div className="space-y-7 pb-12">
      <div className="space-y-4">
        <h1 className="text-3xl font-display font-extrabold text-white">Explorer</h1>
        <div className="relative max-w-xl">
          <Search className="w-5 h-5 text-[#A855F7] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Artistes, chansons, albums, genres, playlists…"
            className="w-full pl-12 pr-10 py-3.5 rounded-full bg-[#17112B] border border-[#2C2050] text-sm text-white placeholder:text-purple-200/50 focus:outline-none focus:border-[#8B2DF5] transition-colors"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-purple-200/60 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scheduled paid discovery sponsored placement */}
        {discoveryAdCampaigns.length > 0 && onTrackAdEvent && (
          <div className="pt-1">
            <SponsoredBannerSlot
              campaign={discoveryAdCampaigns[0]}
              placement={discoveryAdCampaigns[0].format}
              onTrackEvent={onTrackAdEvent}
              onOpenEntity={(camp) => {
                if (camp.format === 'sponsored_album' && camp.targetEntityId && onOpenAlbum) {
                  onOpenAlbum(camp.targetEntityId);
                } else if (camp.format === 'sponsored_artist' && camp.targetEntityId && onOpenArtistProfile) {
                  const found = artists.find((a) => a.id === camp.targetEntityId || a.name === camp.targetEntityId);
                  if (found) onOpenArtistProfile(found);
                }
              }}
            />
          </div>
        )}

        {/* Discovery filter tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'tout', label: 'Tout' },
              { id: 'chansons', label: 'Chansons' },
              { id: 'artistes', label: 'Artistes' },
              { id: 'albums', label: 'Albums' },
              { id: 'playlists', label: 'Playlists' },
              { id: 'nouveautes', label: 'Nouveautés' },
              { id: 'populaires', label: 'Populaires' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === t.id
                  ? 'bg-[#8B2DF5] text-white shadow-[0_0_14px_rgba(139,45,245,0.4)]'
                  : 'bg-[#17112B] text-purple-200/70 hover:bg-[#241B40]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Real-data Recommendations */}
      {!q && !activeGenre && activeTab === 'tout' && recommendedTracks.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-display font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FFB800]" />
            Recommandations réelles pour vous
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {recommendedTracks.map((tr) => (
              <button
                key={tr.id}
                onClick={() => onPlayTrack(tr, recommendedTracks)}
                className="text-left p-3 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer space-y-2"
              >
                <CoverArt
                  src={tr.coverPreview || tr.coverUrl}
                  alt={tr.title}
                  theme={tr.coverTheme}
                  title={tr.title}
                  className="w-full aspect-square"
                  rounded="rounded-xl"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{tr.title}</p>
                  <p className="text-xs text-purple-200/55 truncate">
                    {tr.artistName} · {tr.playsCount.toLocaleString('fr-FR')} écoutes
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Vivid Reference Genre Tiles */}
      {(activeTab === 'tout' || activeTab === 'chansons') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold text-white">Genres musicaux</h2>
            {activeGenre && (
              <button
                onClick={() => setActiveGenre(null)}
                className="text-xs font-semibold text-[#A855F7] hover:underline cursor-pointer"
              >
                Réinitialiser le filtre
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {BROWSE_CATEGORIES.map((cat) => {
              const selected = activeGenre === cat.id;
              const Icon = TILE_ICONS[cat.id] || Music;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveGenre(selected ? null : cat.id)}
                  className={`h-24 rounded-2xl p-4 flex flex-col items-center justify-center gap-1.5 font-display font-extrabold text-base text-white bg-gradient-to-br ${cat.gradient} border transition-transform hover:scale-[1.02] cursor-pointer shadow-lg ${
                    selected ? 'border-white ring-2 ring-white/40' : 'border-white/10'
                  }`}
                >
                  <Icon className="w-6 h-6 text-white" />
                  <span>{cat.title}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Artists results */}
      {(activeTab === 'tout' || activeTab === 'artistes') && mergedArtists.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-display font-bold text-white flex items-center gap-2">
            <User className="w-5 h-5 text-[#A855F7]" />
            Artistes ({mergedArtists.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {mergedArtists.slice(0, activeTab === 'artistes' ? 30 : 5).map((art) => (
              <button
                key={art.id}
                onClick={() => onOpenArtistProfile && onOpenArtistProfile(art)}
                className="p-3 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] flex flex-col items-center text-center gap-2 cursor-pointer transition-colors"
              >
                <CoverArt
                  src={art.avatarUrl}
                  alt={art.name}
                  theme={art.coverTheme}
                  title={art.name}
                  className="w-16 h-16"
                  rounded="rounded-full"
                />
                <div className="min-w-0 w-full">
                  <p className="text-xs font-bold text-white truncate inline-flex items-center gap-1 justify-center max-w-full">
                    <span className="truncate">{art.name}</span>
                    {art.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                  </p>
                  <p className="text-[11px] text-purple-200/55 truncate">{art.genre}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Albums results */}
      {(activeTab === 'tout' || activeTab === 'albums') && albums.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-display font-bold text-white flex items-center gap-2">
            <Disc3 className="w-5 h-5 text-[#A855F7]" />
            Albums & sorties ({albums.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {albums.slice(0, activeTab === 'albums' ? 24 : 4).map((alb) => (
              <button
                key={alb.name}
                onClick={() => onOpenAlbum && onOpenAlbum(alb.name)}
                className="text-left p-3 rounded-2xl bg-[#130E24] hover:bg-[#1D1536] border border-[#241B40] transition-colors cursor-pointer space-y-2"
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
        </section>
      )}

      {/* Trending Playlists Grid */}
      {(activeTab === 'tout' || activeTab === 'playlists') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold text-white">Playlists & classements réels</h2>
            <button
              onClick={onOpenCharts}
              className="text-xs font-semibold text-[#A855F7] hover:underline cursor-pointer"
            >
              Voir les tops &gt;
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              onClick={onOpenCharts}
              className="h-28 rounded-2xl p-4 bg-gradient-to-br from-[#F59E0B] via-[#B45309] to-[#451A03] border border-amber-400/30 flex flex-col items-center justify-center gap-2 text-center hover:scale-[1.02] transition-transform cursor-pointer"
            >
              <Crown className="w-7 h-7 text-[#FFD84D]" />
              <span className="font-display font-extrabold text-sm text-white">Classements IA</span>
            </button>
            {filteredPlaylists.slice(0, activeTab === 'playlists' ? 12 : 3).map((pl, idx) => (
              <button
                key={pl.id}
                onClick={() => onOpenPlaylist(pl.id)}
                className={`h-28 rounded-2xl p-4 border flex flex-col items-center justify-center gap-2 text-center hover:scale-[1.02] transition-transform cursor-pointer ${
                  idx % 3 === 0
                    ? 'bg-gradient-to-br from-[#2563EB] via-[#1E40AF] to-[#0F172A] border-blue-400/30'
                    : idx % 3 === 1
                      ? 'bg-gradient-to-br from-[#16A34A] via-[#0F766E] to-[#052E16] border-emerald-400/30'
                      : 'bg-gradient-to-br from-[#C026D3] via-[#7E22CE] to-[#3B0764] border-fuchsia-400/30'
                }`}
              >
                <Headphones className="w-7 h-7 text-white" />
                <span className="font-display font-extrabold text-sm text-white truncate max-w-full">
                  {pl.title}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Tracks Search Results */}
      {(activeTab === 'tout' || activeTab === 'chansons' || activeTab === 'nouveautes' || activeTab === 'populaires') && (
        <section className="space-y-3">
          <h2 className="text-lg font-display font-bold text-white">
            {activeTab === 'populaires'
              ? 'Titres les plus écoutés (données réelles)'
              : activeTab === 'nouveautes'
                ? 'Nouveautés récentes'
                : query || activeGenre
                  ? `Chansons (${filteredTracks.length})`
                  : 'Catalogue complet'}
          </h2>

          {filteredTracks.length === 0 ? (
            <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-10 text-center">
              <p className="text-sm text-purple-200/60">
                Aucun titre ne correspond à « {query || activeGenre} ».
              </p>
            </div>
          ) : (
            <div className="bg-[#130E24] border border-[#241B40] rounded-2xl overflow-hidden">
              {filteredTracks.map((track) => {
                const active = currentTrack?.id === track.id;
                const liked = likedTrackIds.includes(track.id);
                const dl = downloadedTrackIds.includes(track.id);
                return (
                  <div
                    key={track.id}
                    onClick={() => onPlayTrack(track, filteredTracks)}
                    className="group flex items-center gap-3.5 px-4 py-3 hover:bg-[#1E1638] transition-colors cursor-pointer border-b last:border-b-0 border-[#241B40]/70"
                  >
                    <div className="relative shrink-0">
                      <CoverArt
                        src={track.coverPreview || track.coverUrl}
                        alt={track.title}
                        theme={track.coverTheme}
                        title={track.title}
                        isPodcast={track.synthPreset === 'podcast'}
                        className="w-11 h-11"
                        rounded="rounded-xl"
                      />
                      <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 rounded-xl flex items-center justify-center">
                        {active && isPlaying ? (
                          <Pause className="w-4 h-4 text-white fill-white" />
                        ) : (
                          <Play className="w-4 h-4 text-white fill-white" />
                        )}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold truncate ${active ? 'text-[#A855F7]' : 'text-white'}`}>
                        {track.title}
                      </p>
                      <p className="text-xs text-purple-200/55 truncate">
                        {track.artistName} · {track.album || track.genre} ·{' '}
                        {track.playsCount.toLocaleString('fr-FR')} écoutes
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => onToggleLike(track.id)}
                        className={`p-1.5 rounded-full cursor-pointer ${
                          liked ? 'text-[#1DB954]' : 'text-purple-200/50 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${liked ? 'fill-[#1DB954]' : ''}`} />
                      </button>
                      <button
                        onClick={() => onToggleDownload(track)}
                        title="Télécharger dans Sonora"
                        className={`p-1.5 rounded-full cursor-pointer ${
                          dl ? 'text-[#1DB954]' : 'text-purple-200/50 hover:text-white'
                        }`}
                      >
                        {dl ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => onAddToPlaylist(track.id)}
                        className="p-1.5 rounded-full text-purple-200/50 hover:text-white cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-purple-200/55 w-12 text-right">
                      {formatDuration(track.durationSec)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
