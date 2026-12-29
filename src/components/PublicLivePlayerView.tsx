import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CalendarClock,
  Lock,
  Megaphone,
  MessageSquare,
  Radio,
  Send,
} from 'lucide-react';
import {
  LiveChatMessage,
  LiveShow,
  LiveShowStatus,
  SponsorAd,
} from '../types';

interface PublicLivePlayerViewProps {
  shows: LiveShow[];
  chatMessages: LiveChatMessage[];
  sponsors: SponsorAd[];
  currentUserUid?: string;
  currentUserName?: string;
  onSendChatMessage: (showId: string, body: string) => Promise<void>;
  onRequireAuth: () => void;
}

const STATUS_BADGES: Record<LiveShowStatus, { label: string; cls: string }> = {
  UPCOMING: { label: 'À venir', cls: 'bg-sky-500/20 border-sky-400/50 text-sky-200' },
  PREPARING: { label: 'En préparation', cls: 'bg-amber-500/20 border-amber-400/50 text-amber-200' },
  LIVE: { label: '● EN DIRECT', cls: 'bg-rose-500/25 border-rose-400/70 text-rose-100' },
  INTERRUPTED: { label: 'Interrompu', cls: 'bg-orange-500/20 border-orange-400/50 text-orange-200' },
  ENDED: { label: 'Terminé', cls: 'bg-zinc-800 border-zinc-600 text-zinc-200' },
  REPLAY_AVAILABLE: { label: 'Rediffusion', cls: 'bg-[#1DB954]/20 border-[#1DB954]/60 text-[#86efac]' },
};

const isSafeHttpsUrl = (url?: string) => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

export const PublicLivePlayerView: React.FC<PublicLivePlayerViewProps> = ({
  shows,
  chatMessages,
  sponsors,
  currentUserUid,
  onSendChatMessage,
  onRequireAuth,
}) => {
  const [selectedId, setSelectedId] = useState(shows[0]?.id || '');
  const [chatText, setChatText] = useState('');
  const [sending, setSending] = useState(false);

  const activeShow = useMemo(
    () =>
      shows.find((s) => s.id === selectedId) ||
      shows.find((s) => s.status === 'LIVE') ||
      shows[0] ||
      null,
    [shows, selectedId]
  );

  const visibleMessages = useMemo(
    () =>
      activeShow
        ? chatMessages.filter((m) => m.showId === activeShow.id && !m.hidden)
        : [],
    [chatMessages, activeShow]
  );

  const showSponsors = useMemo(
    () =>
      activeShow ? sponsors.filter((sp) => activeShow.sponsorIds.includes(sp.id)) : [],
    [sponsors, activeShow]
  );

  const isBlocked = Boolean(
    activeShow && currentUserUid && activeShow.liveChatBlockedUids?.includes(currentUserUid)
  );

  const replayRightsVerified = Boolean(
    activeShow &&
      (activeShow.playlistTrackIds.length === 0 ||
        activeShow.playlistTrackIds.every(
          (tid) => activeShow.musicRights.find((r) => r.trackId === tid)?.replayAllowed
        ))
  );

  const playableUrl =
    activeShow?.status === 'LIVE' && isSafeHttpsUrl(activeShow.streamUrl)
      ? activeShow.streamUrl
      : activeShow?.status === 'REPLAY_AVAILABLE' &&
          replayRightsVerified &&
          isSafeHttpsUrl(activeShow.replayUrl || activeShow.streamUrl)
        ? activeShow.replayUrl || activeShow.streamUrl
        : undefined;

  if (!activeShow) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4 sonora-panel-framed p-8">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1DB954]/15 border-2 border-[#1DB954]/40 flex items-center justify-center">
          <Radio className="w-7 h-7 text-[#1DB954]" />
        </div>
        <h1 className="text-2xl font-black text-white">Sonora Live</h1>
        <p className="text-sm text-purple-200/75 max-w-md mx-auto">
          Aucune émission officielle n’est programmée pour le moment. Revenez bientôt pour suivre
          nos directs musicaux, classements commentés et invités exclusifs.
        </p>
      </div>
    );
  }

  const badge = STATUS_BADGES[activeShow.status];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header & show selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-black uppercase tracking-wider text-[#1DB954] flex items-center gap-2">
            <Radio className="w-4 h-4" /> Émissions officielles Sonora Live
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-white">{activeShow.title}</h1>
        </div>
        {shows.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto">
            {shows.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`px-4 py-2 rounded-full text-xs font-black border-2 whitespace-nowrap cursor-pointer ${
                  activeShow.id === s.id
                    ? 'bg-[#1DB954] text-black border-[#86efac]'
                    : 'bg-[#130E24] text-purple-100 border-[#2F2358]'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5">
        {/* Main Player */}
        <div className="space-y-4">
          <div className="sonora-panel-framed overflow-hidden">
            <div className="relative aspect-video bg-[#080512] flex items-center justify-center">
              {playableUrl && activeShow.streamKind !== 'audio_stream' ? (
                <video
                  src={playableUrl}
                  controls
                  autoPlay={activeShow.status === 'LIVE'}
                  playsInline
                  poster={activeShow.posterDataUrl}
                  className="w-full h-full object-contain bg-black"
                />
              ) : playableUrl && activeShow.streamKind === 'audio_stream' ? (
                <div className="p-8 text-center space-y-4 w-full max-w-md">
                  {activeShow.posterDataUrl && (
                    <img
                      src={activeShow.posterDataUrl}
                      alt={activeShow.title}
                      className="w-36 h-36 mx-auto rounded-2xl object-cover border-2 border-[#3B266D]"
                    />
                  )}
                  <audio src={playableUrl} controls className="w-full" />
                </div>
              ) : (
                <div className="p-8 text-center space-y-3 max-w-lg">
                  {activeShow.posterDataUrl && (
                    <img
                      src={activeShow.posterDataUrl}
                      alt={activeShow.title}
                      className="w-full max-h-48 rounded-2xl object-cover border border-[#3B266D] mb-2"
                    />
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                  <h2 className="text-lg font-black text-white">
                    {activeShow.status === 'LIVE'
                      ? 'Flux de diffusion en attente de connexion réelle'
                      : activeShow.status === 'REPLAY_AVAILABLE' && !replayRightsVerified
                        ? 'Rediffusion suspendue : droits musicaux en cours de vérification'
                        : activeShow.status === 'INTERRUPTED'
                          ? 'L’émission est momentanément interrompue'
                          : activeShow.status === 'ENDED'
                            ? 'Cette émission est terminée'
                            : 'Diffusion à venir — Restez connectés'}
                  </h2>
                  {activeShow.scheduledFor && (
                    <p className="text-xs text-purple-200/70 flex items-center justify-center gap-1.5">
                      <CalendarClock className="w-4 h-4 text-[#1DB954]" />
                      {new Date(activeShow.scheduledFor).toLocaleString('fr-FR')}
                    </p>
                  )}
                  <p className="text-[11px] text-purple-200/55 flex items-center justify-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                    Seules les diffusions audio/vidéo réelles vérifiées sont lues ici.
                  </p>
                </div>
              )}
            </div>

            <div className="p-5 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-3 py-0.5 rounded-full border text-[11px] font-black ${badge.cls}`}>
                  {badge.label}
                </span>
                {activeShow.theme && (
                  <span className="text-xs font-bold text-[#A855F7]">{activeShow.theme}</span>
                )}
              </div>
              <p className="text-sm text-purple-100/85 leading-relaxed">
                {activeShow.description || 'Émission officielle produite sur Sonora Live.'}
              </p>
              {activeShow.officialAnnouncement && (
                <div className="rounded-xl bg-[#1DB954]/15 border border-[#1DB954]/45 p-3 text-xs text-emerald-100 flex items-start gap-2">
                  <Megaphone className="w-4 h-4 text-[#1DB954] shrink-0 mt-0.5" />
                  <span>{activeShow.officialAnnouncement}</span>
                </div>
              )}
            </div>
          </div>

          {/* Sponsors */}
          {showSponsors.length > 0 && (
            <div className="sonora-panel-framed p-5 space-y-3">
              <h3 className="text-sm font-black text-white">Partenaires & Sponsors de l’émission</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {showSponsors.map((sp) => (
                  <div key={sp.id} className="rounded-2xl bg-black/35 border border-[#2C2050] p-3 flex items-center gap-3">
                    {sp.imageDataUrl && (
                      <img src={sp.imageDataUrl} alt={sp.title} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-black text-white truncate">{sp.sponsorName}</p>
                      <p className="text-[11px] text-purple-200/70 truncate">{sp.title}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Chat Panel */}
        <aside className="sonora-panel-framed flex flex-col h-[560px] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#2C2050] bg-black/30 flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#1DB954]" />
              Chat de l’émission
            </h3>
            <span className="text-[10px] font-bold text-purple-200/60">
              {!activeShow.chatEnabled
                ? 'Fermé'
                : activeShow.chatSuspended
                  ? 'En pause'
                  : `${visibleMessages.length} msg`}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {visibleMessages.length === 0 ? (
              <p className="text-xs text-purple-200/55 text-center pt-10">
                Aucun message pour le moment. Soyez le premier à réagir !
              </p>
            ) : (
              visibleMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl px-3 py-2 text-xs border ${
                    msg.isOfficial
                      ? 'bg-[#1DB954]/15 border-[#1DB954]/50 text-emerald-50'
                      : 'bg-black/35 border-[#2C2050] text-purple-100'
                  }`}
                >
                  <p className="font-black text-[11px] mb-0.5 text-white">
                    {msg.isOfficial ? '★ Sonora Officiel' : msg.senderName}
                  </p>
                  <p className="leading-snug">{msg.body}</p>
                </div>
              ))
            )}
          </div>

          <div className="p-3 border-t border-[#2C2050] bg-black/40">
            {!activeShow.chatEnabled || activeShow.chatSuspended ? (
              <p className="text-xs text-purple-200/60 flex items-center justify-center gap-1.5 py-2">
                <Lock className="w-3.5 h-3.5" />
                {activeShow.chatSuspended
                  ? 'Chat temporairement suspendu par la modération.'
                  : 'Le chat est désactivé pour cette émission.'}
              </p>
            ) : isBlocked ? (
              <p className="text-xs text-rose-300 flex items-center justify-center gap-1.5 py-2">
                <Ban className="w-3.5 h-3.5" />
                Vous ne pouvez plus envoyer de messages dans ce chat.
              </p>
            ) : !currentUserUid ? (
              <button
                type="button"
                onClick={onRequireAuth}
                className="btn-spotify w-full !min-h-[42px] !text-xs"
              >
                Se connecter pour participer au chat
              </button>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!chatText.trim() || sending) return;
                  setSending(true);
                  try {
                    await onSendChatMessage(activeShow.id, chatText.trim().slice(0, 800));
                    setChatText('');
                  } finally {
                    setSending(false);
                  }
                }}
                className="flex gap-2"
              >
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Écrire un message..."
                  maxLength={800}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2F2358] text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={sending || !chatText.trim()}
                  className="btn-spotify !min-h-[38px] !px-3.5"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
