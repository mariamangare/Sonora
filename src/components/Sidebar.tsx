import React from 'react';
import {
  Award,
  BarChart3,
  Briefcase,
  Crown,
  Download,
  Globe,
  Heart,
  Home,
  Library,
  MessageSquare,
  Plus,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  Trophy,
  Upload,
} from 'lucide-react';
import { AppView, BrandConfig, Playlist } from '../types';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  currentView: AppView;
  selectedPlaylistId: string | null;
  playlists: Playlist[];
  brand: BrandConfig;
  likedCount: number;
  downloadedCount: number;
  isAdmin: boolean;
  pendingRequestsCount: number;
  pendingReportsCount?: number;
  hasLiveNow?: boolean;
  onNavigate: (view: AppView, playlistId?: string) => void;
  onCreatePlaylist: () => void;
  onOpenPublish: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  selectedPlaylistId,
  playlists,
  brand,
  likedCount,
  downloadedCount,
  isAdmin,
  pendingRequestsCount,
  pendingReportsCount = 0,
  hasLiveNow = false,
  onNavigate,
  onCreatePlaylist,
  onOpenPublish,
}) => {
  const navBtnClass = (active: boolean) =>
    `w-full flex items-center gap-3.5 px-4 py-3 min-h-[46px] rounded-2xl text-sm font-extrabold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer border-2 ${
      active
        ? 'bg-[#8B2DF5]/25 text-white border-[#A855F7]/70 shadow-[0_6px_20px_rgba(139,45,245,0.28)]'
        : 'text-purple-100/80 hover:text-white hover:bg-[#1E1638] border-[#241B40]/80 hover:border-[#433378]'
    }`;

  const totalPendingAdmin = pendingRequestsCount + pendingReportsCount;

  return (
    <aside className="hidden lg:flex flex-col w-[276px] shrink-0 bg-[#090612] p-3 gap-3 h-full select-none">
      {/* Brand + Main navigation */}
      <div className="bg-[#130E24] border-2 border-[#2F2358] rounded-3xl p-3.5 flex flex-col gap-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center px-2.5 py-2 mb-1.5 text-left cursor-pointer"
        >
          <BrandLogo brand={brand} size="md" showName showTagline />
        </button>

        <button onClick={() => onNavigate('home')} className={navBtnClass(currentView === 'home')}>
          <Home className={`w-5 h-5 shrink-0 ${currentView === 'home' ? 'text-[#A855F7]' : ''}`} />
          Accueil
        </button>
        <button onClick={() => onNavigate('search')} className={navBtnClass(currentView === 'search')}>
          <Search className={`w-5 h-5 shrink-0 ${currentView === 'search' ? 'text-[#A855F7]' : ''}`} />
          Explorer
        </button>
        <button onClick={() => onNavigate('charts')} className={navBtnClass(currentView === 'charts')}>
          <Trophy className="w-5 h-5 shrink-0 text-[#FFB800]" />
          Classements IA
        </button>
        <button onClick={() => onNavigate('live')} className={navBtnClass(currentView === 'live')}>
          <Radio className={`w-5 h-5 shrink-0 ${hasLiveNow ? 'text-rose-400' : 'text-[#1DB954]'}`} />
          <span>Sonora Live</span>
          {hasLiveNow && (
            <span className="ml-auto px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/60 text-[10px] font-black text-rose-200">
              LIVE
            </span>
          )}
        </button>
        <button onClick={() => onNavigate('ecosystem')} className={navBtnClass(currentView === 'ecosystem')}>
          <Award className="w-5 h-5 shrink-0 text-[#EC4899]" />
          Social & Awards
        </button>
        <button onClick={() => onNavigate('hub')} className={navBtnClass(currentView === 'hub')}>
          <Globe className="w-5 h-5 shrink-0 text-[#38BDF8]" />
          Réseau & 12 Orgs
        </button>
        <button
          onClick={() => onNavigate('subscriptions')}
          className={navBtnClass(currentView === 'subscriptions' || currentView === 'checkout')}
        >
          <Crown className="w-5 h-5 shrink-0 text-[#FFB800]" />
          Premium & Boosts
        </button>

        <button
          onClick={onOpenPublish}
          className={`mt-2.5 w-full min-h-[50px] py-3 px-4 rounded-full text-sm font-black tracking-wide inline-flex items-center justify-center gap-2 transition-all cursor-pointer border-2 ${
            currentView === 'publish'
              ? 'bg-[#1DB954] text-black border-[#86efac]/70 shadow-[0_10px_28px_rgba(29,185,84,0.4)]'
              : 'btn-sunset'
          }`}
        >
          <Upload className="w-4 h-4" />
          Publier une chanson
        </button>
      </div>

      {/* Workspaces: Artist Studio, Messages, Settings, Admin (STRICTLY ADMIN-ONLY) */}
      <div className="bg-[#130E24] border-2 border-[#2F2358] rounded-3xl p-3.5 flex flex-col gap-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
        <p className="px-3 pt-1 pb-1.5 text-[11px] font-black text-purple-200/60 uppercase tracking-wider">
          Créateur & Compte
        </p>
        <button onClick={() => onNavigate('studio')} className={navBtnClass(currentView === 'studio')}>
          <BarChart3 className="w-5 h-5 shrink-0 text-[#A855F7]" />
          Studio Artiste
        </button>
        <button onClick={() => onNavigate('advertisers')} className={navBtnClass(currentView === 'advertisers')}>
          <Briefcase className="w-5 h-5 shrink-0 text-[#FFB800]" />
          Espace Annonceurs
        </button>
        <button onClick={() => onNavigate('messages')} className={navBtnClass(currentView === 'messages')}>
          <MessageSquare className="w-5 h-5 shrink-0 text-[#1DB954]" />
          Messagerie
        </button>
        <button onClick={() => onNavigate('settings')} className={navBtnClass(currentView === 'settings')}>
          <Settings className="w-5 h-5 shrink-0 text-purple-200/80" />
          Profil & Paramètres
        </button>
        {isAdmin && (
          <button onClick={() => onNavigate('admin')} className={navBtnClass(currentView === 'admin')}>
            <ShieldCheck className="w-5 h-5 shrink-0 text-[#1DB954]" />
            <span className="truncate">Administration</span>
            {totalPendingAdmin > 0 && (
              <span className="ml-auto px-2.5 py-0.5 rounded-full bg-[#FFB800]/20 border border-[#FFB800]/50 text-[11px] font-mono tabular-nums text-[#FFB800] font-black">
                {totalPendingAdmin}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Library */}
      <div className="bg-[#130E24] border-2 border-[#2F2358] rounded-3xl p-3.5 flex-1 flex flex-col min-h-0 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
        <div className="flex items-center justify-between px-2.5 py-1.5 mb-2">
          <button
            onClick={() => onNavigate('library')}
            className={`flex items-center gap-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              currentView === 'library' ? 'text-white' : 'text-purple-100/70 hover:text-white'
            }`}
          >
            <Library className="w-5 h-5 shrink-0 text-[#A855F7]" />
            Bibliothèque
          </button>
          <button
            onClick={onCreatePlaylist}
            title="Créer une playlist"
            className="w-8 h-8 rounded-full flex items-center justify-center text-purple-200/70 hover:text-white hover:bg-[#251C45] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto sonora-scroll pr-1 flex flex-col gap-1">
          <button
            onClick={() => onNavigate('playlist', 'liked')}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
              currentView === 'playlist' && selectedPlaylistId === 'liked'
                ? 'bg-[#8B2DF5]/20 text-white'
                : 'hover:bg-[#1E1638] text-purple-100/80'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#8B2DF5] to-[#C026D3] flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 text-white fill-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">Mes favoris</p>
              <p className="text-xs text-purple-200/50 tabular-nums">{likedCount} titres</p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('playlist', 'downloaded')}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
              currentView === 'playlist' && selectedPlaylistId === 'downloaded'
                ? 'bg-[#1DB954]/15 text-white'
                : 'hover:bg-[#1E1638] text-purple-100/80'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#1DB954] to-[#0D9488] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">Téléchargés</p>
              <p className="text-xs text-purple-200/50 tabular-nums">{downloadedCount} hors ligne</p>
            </div>
          </button>

          {playlists.map((pl) => {
            const active = currentView === 'playlist' && selectedPlaylistId === pl.id;
            return (
              <button
                key={pl.id}
                onClick={() => onNavigate('playlist', pl.id)}
                className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#8B2DF5]/20 text-white' : 'hover:bg-[#1E1638] text-purple-100/80'
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-[#251C45] border border-[#322658] flex items-center justify-center shrink-0 text-xs font-bold text-purple-100">
                  {pl.title.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{pl.title}</p>
                  <p className="text-xs text-purple-200/50 truncate">
                    Playlist · {pl.trackIds.length} titres
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
