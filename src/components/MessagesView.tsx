import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Bell,
  Check,
  CheckCheck,
  Flag,
  HelpCircle,
  LifeBuoy,
  Lock,
  MessageSquare,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AdminMessage,
  ArtistMessagingSettings,
  ArtistProfile,
  ChatMessageRecord,
  ConversationRecord,
  SupportTicket,
  SupportTicketCategory,
  UserBlockRecord,
  UserNotificationRecord,
} from '../types';

type MessagingTab = 'direct' | 'support' | 'notifications';

interface MessagesViewProps {
  isAuthenticated: boolean;
  currentUid?: string;
  currentDisplayName?: string;
  messages: AdminMessage[];
  onSendMessage: (body: string) => Promise<void>;
  onRequireAuth: () => void;
  // SON-MESSAGING-004 full real-time props
  artists?: ArtistProfile[];
  followedArtistIds?: string[];
  conversations?: ConversationRecord[];
  chatMessages?: ChatMessageRecord[];
  supportTickets?: SupportTicket[];
  userBlocks?: UserBlockRecord[];
  artistMessagingSettings?: ArtistMessagingSettings[];
  userNotifications?: UserNotificationRecord[];
  onCreateConversation?: (targetUid: string, targetName: string, type: 'direct' | 'artist', firstMessage: string) => Promise<string | null>;
  onSendChatMessage?: (conversation: ConversationRecord, content: string) => Promise<void>;
  onMarkConversationRead?: (conversation: ConversationRecord) => Promise<void>;
  onReportConversation?: (conversationId: string, reason: string, messageId?: string, reportedUid?: string) => Promise<void>;
  onBlockUser?: (blockedUid: string, blockedName: string) => Promise<void>;
  onUnblockUser?: (blockedUid: string) => Promise<void>;
  onCreateSupportTicket?: (payload: {
    category: SupportTicketCategory;
    subject: string;
    description: string;
    priority: 'normal' | 'high' | 'urgent';
  }) => Promise<void>;
  onReplySupportTicket?: (ticket: SupportTicket, body: string) => Promise<void>;
  onMarkNotificationRead?: (notifId: string) => Promise<void>;
  onNotify?: (msg: string) => void;
}

const SUPPORT_CATEGORIES: { id: SupportTicketCategory; label: string }[] = [
  { id: 'general', label: 'Questions générales' },
  { id: 'technical', label: 'Problème technique' },
  { id: 'claim', label: 'Contestation / réclamation' },
  { id: 'content_report', label: 'Signalement de contenu' },
  { id: 'account', label: 'Problème lié au compte' },
  { id: 'payment', label: 'Difficulté de paiement' },
  { id: 'assistance', label: 'Demande d’assistance' },
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  NEW: { label: 'Nouveau', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  open: { label: 'Ouvert', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  ASSIGNED: { label: 'Attribué', cls: 'bg-purple-500/20 text-purple-200 border-purple-400/40' },
  IN_PROGRESS: { label: 'En cours', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
  in_review: { label: 'En cours', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
  WAITING_FOR_USER: { label: 'En attente de vous', cls: 'bg-pink-500/20 text-pink-200 border-pink-400/40' },
  waiting_user: { label: 'En attente de vous', cls: 'bg-pink-500/20 text-pink-200 border-pink-400/40' },
  RESOLVED: { label: 'Résolu', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  resolved: { label: 'Résolu', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  CLOSED: { label: 'Clôturé', cls: 'bg-zinc-700/60 text-zinc-300 border-zinc-600' },
  rejected: { label: 'Clôturé', cls: 'bg-zinc-700/60 text-zinc-300 border-zinc-600' },
};

function getTsMs(ts: unknown): number {
  if (typeof ts === 'object' && ts && 'toMillis' in ts) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function formatDateTime(ts: unknown): string {
  const ms = getTsMs(ts);
  const d = ms ? new Date(ms) : new Date();
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  isAuthenticated,
  currentUid,
  messages,
  onSendMessage,
  onRequireAuth,
  artists = [],
  followedArtistIds = [],
  conversations = [],
  chatMessages = [],
  supportTickets = [],
  userBlocks = [],
  artistMessagingSettings = [],
  userNotifications = [],
  onCreateConversation,
  onSendChatMessage,
  onMarkConversationRead,
  onReportConversation,
  onBlockUser,
  onUnblockUser,
  onCreateSupportTicket,
  onReplySupportTicket,
  onMarkNotificationRead,
  onNotify,
}) => {
  const [tab, setTab] = useState<MessagingTab>('support');
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  // New conversation modal
  const [showNewConvModal, setShowNewConvModal] = useState(false);
  const [targetArtistId, setTargetArtistId] = useState('');
  const [newConvFirstMsg, setNewConvFirstMsg] = useState('');

  // Report modal
  const [reportTarget, setReportTarget] = useState<{ convId: string; msgId?: string; reportedUid?: string } | null>(null);
  const [reportReason, setReportReason] = useState('');

  // New support ticket modal
  const [showNewTicketForm, setShowNewTicketForm] = useState(false);
  const [ticketCategory, setTicketCategory] = useState<SupportTicketCategory>('general');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketPriority, setTicketPriority] = useState<'normal' | 'high' | 'urgent'>('normal');
  const [ticketReplyText, setTicketReplyText] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const myDirectMessagesLegacy = useMemo(() => {
    if (!currentUid) return [];
    return messages
      .filter((m) => m.userId === currentUid)
      .sort((a, b) => getTsMs(a.createdAt) - getTsMs(b.createdAt));
  }, [messages, currentUid]);

  const myConversations = useMemo(() => {
    if (!currentUid) return [];
    return conversations
      .filter((c) => c.participants.includes(currentUid))
      .sort((a, b) => getTsMs(b.updatedAt) - getTsMs(a.updatedAt));
  }, [conversations, currentUid]);

  const activeConv = useMemo(
    () => myConversations.find((c) => c.id === activeConvId) || null,
    [myConversations, activeConvId]
  );

  const activeConvMsgs = useMemo(() => {
    if (!activeConv) return [];
    return chatMessages
      .filter((m) => m.conversationId === activeConv.id)
      .sort((a, b) => getTsMs(a.createdAt) - getTsMs(b.createdAt));
  }, [chatMessages, activeConv]);

  const myTickets = useMemo(() => {
    if (!currentUid) return [];
    return supportTickets
      .filter((t) => t.userUid === currentUid)
      .sort((a, b) => getTsMs(b.updatedAt) - getTsMs(a.updatedAt));
  }, [supportTickets, currentUid]);

  const activeTicket = useMemo(
    () => myTickets.find((t) => t.id === activeTicketId) || myTickets[0] || null,
    [myTickets, activeTicketId]
  );

  const myBlocks = useMemo(
    () => (currentUid ? userBlocks.filter((b) => b.blockerUid === currentUid) : []),
    [userBlocks, currentUid]
  );

  const myNotifications = useMemo(() => {
    if (!currentUid) return [];
    return userNotifications
      .filter((n) => n.recipientUid === currentUid)
      .sort((a, b) => getTsMs(b.createdAt) - getTsMs(a.createdAt));
  }, [userNotifications, currentUid]);

  const totalUnreadDirect = useMemo(() => {
    if (!currentUid) return 0;
    return myConversations.reduce((sum, c) => sum + (Number(c.unreadBy?.[currentUid]) || 0), 0);
  }, [myConversations, currentUid]);

  const totalUnreadNotifs = useMemo(
    () => myNotifications.filter((n) => !n.isRead).length,
    [myNotifications]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConvMsgs.length, myDirectMessagesLegacy.length, activeConvId]);

  useEffect(() => {
    if (activeConv && currentUid && (Number(activeConv.unreadBy?.[currentUid]) || 0) > 0 && onMarkConversationRead) {
      void onMarkConversationRead(activeConv);
    }
  }, [activeConv, currentUid, onMarkConversationRead]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-[#1DB954]/15 border-2 border-[#1DB954]/40 flex items-center justify-center mx-auto">
          <MessageSquare className="w-8 h-8 text-[#1DB954]" />
        </div>
        <h1 className="text-2xl font-black text-white">Centre de messagerie Sonora</h1>
        <p className="text-sm text-zinc-300">
          Connectez-vous pour échanger en privé avec vos artistes favoris, suivre vos notifications et contacter l’équipe Sonora.
        </p>
        <button onClick={onRequireAuth} className="btn-spotify px-8 py-3 text-sm">
          Se connecter
        </button>
      </div>
    );
  }

  const getOtherParticipant = (conv: ConversationRecord) => {
    const otherUid = conv.participants.find((id) => id !== currentUid) || '';
    const otherName = conv.participantNames?.[otherUid] || 'Membre Sonora';
    return { otherUid, otherName };
  };

  const isUserBlocked = (uid: string) => myBlocks.some((b) => b.blockedUid === uid);

  const isBlockedByOther = (uid: string) =>
    Boolean(currentUid && userBlocks.some((b) => b.blockerUid === uid && b.blockedUid === currentUid));

  const handleLegacySupportSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await onSendMessage(text.trim());
      setText('');
    } finally {
      setSending(false);
    }
  };

  const handleDirectSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !text.trim() || !onSendChatMessage) return;
    const { otherUid } = getOtherParticipant(activeConv);
    if (isUserBlocked(otherUid)) {
      onNotify?.('Vous avez bloqué cet utilisateur. Débloquez-le pour écrire.');
      return;
    }
    if (isBlockedByOther(otherUid)) {
      onNotify?.('Impossible d’envoyer ce message pour le moment.');
      return;
    }
    setSending(true);
    try {
      await onSendChatMessage(activeConv, text.trim());
      setText('');
    } finally {
      setSending(false);
    }
  };

  const handleStartNewConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetArtistId || !newConvFirstMsg.trim() || !onCreateConversation) return;
    const artist = artists.find((a) => a.id === targetArtistId);
    if (!artist) return;

    const targetUid = artist.ownerUid || artist.id;
    if (targetUid === currentUid) {
      onNotify?.('Vous ne pouvez pas ouvrir une conversation avec vous-même.');
      return;
    }
    if (isUserBlocked(targetUid) || isBlockedByOther(targetUid)) {
      onNotify?.('Cette conversation ne peut pas être ouverte à cause des paramètres de blocage.');
      return;
    }

    // Enforce SONORA_ARTIST_MESSAGING reception rules
    const setting = artistMessagingSettings.find((s) => s.artistUid === targetUid);
    if (setting?.acceptFrom === 'none') {
      onNotify?.(`${artist.name} a désactivé la réception de nouveaux messages.`);
      return;
    }
    if (setting?.acceptFrom === 'followers' && !followedArtistIds.includes(artist.id)) {
      onNotify?.(`${artist.name} accepte uniquement les messages de ses abonnés. Abonnez-vous d’abord.`);
      return;
    }

    setSending(true);
    try {
      const convId = await onCreateConversation(targetUid, artist.name, 'artist', newConvFirstMsg.trim());
      if (convId) {
        setActiveConvId(convId);
        setTab('direct');
      }
      setShowNewConvModal(false);
      setTargetArtistId('');
      setNewConvFirstMsg('');
    } finally {
      setSending(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateSupportTicket || !ticketSubject.trim() || !ticketDesc.trim()) return;
    setSending(true);
    try {
      await onCreateSupportTicket({
        category: ticketCategory,
        subject: ticketSubject.trim(),
        description: ticketDesc.trim(),
        priority: ticketPriority,
      });
      setTicketSubject('');
      setTicketDesc('');
      setShowNewTicketForm(false);
    } finally {
      setSending(false);
    }
  };

  const handleSendTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !ticketReplyText.trim() || !onReplySupportTicket) return;
    setSending(true);
    try {
      await onReplySupportTicket(activeTicket, ticketReplyText.trim());
      setTicketReplyText('');
    } finally {
      setSending(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !reportReason.trim() || !onReportConversation) return;
    setSending(true);
    try {
      await onReportConversation(
        reportTarget.convId,
        reportReason.trim(),
        reportTarget.msgId,
        reportTarget.reportedUid
      );
      setReportTarget(null);
      setReportReason('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-12 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-black text-white flex items-center gap-2.5">
            <MessageSquare className="w-7 h-7 text-[#1DB954]" />
            Messagerie Sonora
          </h1>
          <p className="text-xs text-zinc-300 mt-1">
            Échanges privés sécurisés avec vos artistes et contact direct avec l’équipe Sonora.
          </p>
        </div>
        {onCreateConversation && (
          <button
            type="button"
            onClick={() => setShowNewConvModal(true)}
            className="btn-spotify px-5 py-2.5 text-sm"
          >
            <MessageSquarePlus className="w-4 h-4" />
            Nouveau message
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTab('support')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold cursor-pointer whitespace-nowrap border-2 transition-all ${
            tab === 'support'
              ? 'bg-[#1DB954] border-[#1DB954] text-black'
              : 'bg-[#151026] border-[#2C2050] text-zinc-200 hover:border-[#1DB954]/60'
          }`}
        >
          <LifeBuoy className="w-4 h-4" />
          Équipe Sonora & Support
          {myTickets.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-black/25 text-[10px] font-black">
              {myTickets.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab('direct')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold cursor-pointer whitespace-nowrap border-2 transition-all ${
            tab === 'direct'
              ? 'bg-[#1DB954] border-[#1DB954] text-black'
              : 'bg-[#151026] border-[#2C2050] text-zinc-200 hover:border-[#1DB954]/60'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Messages privés & Artistes
          {totalUnreadDirect > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
              {totalUnreadDirect}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab('notifications')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold cursor-pointer whitespace-nowrap border-2 transition-all ${
            tab === 'notifications'
              ? 'bg-[#1DB954] border-[#1DB954] text-black'
              : 'bg-[#151026] border-[#2C2050] text-zinc-200 hover:border-[#1DB954]/60'
          }`}
        >
          <Bell className="w-4 h-4" />
          Notifications
          {totalUnreadNotifs > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#FFB800] text-black text-[10px] font-black">
              {totalUnreadNotifs}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: SUPPORT (Direct chat + Structured Support Tickets) */}
      {tab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Structured Support Tickets */}
          <div className="lg:col-span-5 sonora-panel-framed p-4 space-y-3 flex flex-col max-h-[600px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-white flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#1DB954]" />
                Mes demandes d’aide ({myTickets.length})
              </h2>
              {onCreateSupportTicket && (
                <button
                  type="button"
                  onClick={() => setShowNewTicketForm((v) => !v)}
                  className="px-3 py-1.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-[11px] font-black cursor-pointer"
                >
                  {showNewTicketForm ? 'Fermer' : '+ Nouvelle demande'}
                </button>
              )}
            </div>

            {showNewTicketForm && (
              <form onSubmit={handleCreateTicket} className="rounded-2xl bg-black/50 border border-[#2F2358] p-3.5 space-y-2.5 text-xs">
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value as SupportTicketCategory)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0D081C] border border-[#2F2358] text-white"
                >
                  {SUPPORT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  maxLength={140}
                  placeholder="Objet de votre demande"
                  className="w-full px-3 py-2 rounded-lg bg-[#0D081C] border border-[#2F2358] text-white"
                />
                <textarea
                  required
                  rows={3}
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  maxLength={1400}
                  placeholder="Décrivez précisément votre question ou problème..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0D081C] border border-[#2F2358] text-white resize-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={ticketPriority}
                    onChange={(e) => setTicketPriority(e.target.value as 'normal' | 'high' | 'urgent')}
                    className="px-3 py-1.5 rounded-lg bg-[#0D081C] border border-[#2F2358] text-white"
                  >
                    <option value="normal">Priorité normale</option>
                    <option value="high">Priorité haute</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <button type="submit" disabled={sending} className="btn-spotify !min-h-[34px] !px-4 !text-xs">
                    Envoyer
                  </button>
                </div>
              </form>
            )}

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {myTickets.length === 0 ? (
                <p className="text-xs text-zinc-400 py-4 text-center">
                  Aucune demande enregistrée. Utilisez le bouton ci-dessus ou écrivez directement ci-contre.
                </p>
              ) : (
                myTickets.map((t) => {
                  const badge = STATUS_BADGE[t.status] || STATUS_BADGE.NEW;
                  const catLabel = SUPPORT_CATEGORIES.find((c) => c.id === t.category)?.label || t.category;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTicketId(t.id)}
                      className={`w-full text-left rounded-2xl p-3 border transition-all cursor-pointer space-y-1 ${
                        activeTicket?.id === t.id
                          ? 'bg-[#1DB954]/15 border-[#1DB954]'
                          : 'bg-black/35 border-[#2C2050] hover:border-purple-400/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">{t.subject}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border shrink-0 ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 truncate">{catLabel}</p>
                      <p className="text-[10px] text-zinc-500">
                        {formatDateTime(t.updatedAt)} · {t.replies.length} réponse{t.replies.length > 1 ? 's' : ''}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right side: Active Ticket thread OR direct team chat */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#222d34] shadow-2xl bg-[#0b141a] flex flex-col h-[600px]">
            {activeTicket ? (
              <>
                <div className="px-4 py-3.5 bg-[#202c33] border-b border-[#2a3942] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{activeTicket.subject}</p>
                    <p className="text-[11px] text-emerald-300">
                      {SUPPORT_CATEGORIES.find((c) => c.id === activeTicket.category)?.label || activeTicket.category}
                      {activeTicket.department ? ` · Service : ${activeTicket.department}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTicketId(null)}
                    className="text-xs text-zinc-300 hover:text-white px-2.5 py-1 rounded-full bg-white/10 cursor-pointer"
                  >
                    Chat direct
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto sonora-scroll wa-chat-bg px-4 py-4 space-y-2.5">
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-xl rounded-tr-none bg-[#005c4b] px-3.5 py-2.5 text-sm text-[#e9edef] space-y-1">
                      <p className="text-[10px] font-bold text-emerald-200/90">Demande initiale</p>
                      <p className="whitespace-pre-wrap break-words">{activeTicket.description}</p>
                      <p className="text-[10px] text-right text-[#8696a0]">{formatDateTime(activeTicket.createdAt)}</p>
                    </div>
                  </div>
                  {activeTicket.replies.map((r, idx) => {
                    const isMine = r.senderRole === 'user';
                    return (
                      <div key={idx} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm text-[#e9edef] space-y-1 ${
                            isMine ? 'bg-[#005c4b] rounded-tr-none' : 'bg-[#202c33] rounded-tl-none'
                          }`}
                        >
                          {!isMine && (
                            <p className="text-[11px] font-bold text-[#00a884]">
                              {r.senderName || 'Équipe Sonora'}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap break-words">{r.body}</p>
                          <p className="text-[10px] text-right text-[#8696a0]">
                            {formatDateTime(r.at)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <form
                  onSubmit={handleSendTicketReply}
                  className="px-3 py-2.5 bg-[#202c33] border-t border-[#2a3942] flex items-center gap-2.5"
                >
                  <input
                    value={ticketReplyText}
                    onChange={(e) => setTicketReplyText(e.target.value)}
                    maxLength={1200}
                    placeholder="Répondre à cette demande..."
                    className="flex-1 px-4 py-2.5 rounded-lg bg-[#2a3942] text-sm text-white placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !ticketReplyText.trim()}
                    className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#06cf9c] text-[#0b141a] flex items-center justify-center cursor-pointer disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="h-16 px-4 bg-[#202c33] border-b border-[#2a3942] flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#00a884] text-[#0b141a] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#e9edef] truncate">Équipe Sonora Officiel</p>
                      <p className="text-[11px] text-[#00a884] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00a884]" />
                        Support direct privé
                      </p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[#8696a0]">
                    <Lock className="w-3 h-3" /> Privé & vérifié
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto sonora-scroll wa-chat-bg px-4 py-5 space-y-2.5">
                  {myDirectMessagesLegacy.length === 0 ? (
                    <div className="flex justify-center pt-10">
                      <div className="max-w-sm rounded-xl bg-[#182229] border border-[#2a3942] px-4 py-3 text-center text-xs text-[#aebac1] leading-relaxed">
                        Écrivez votre message à l’équipe Sonora. Vos échanges restent strictement privés.
                      </div>
                    </div>
                  ) : (
                    myDirectMessagesLegacy.map((msg) => {
                      const isMine = msg.senderRole !== 'admin';
                      return (
                        <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[82%] px-3.5 py-2 text-[13.5px] leading-snug shadow-sm ${
                              isMine
                                ? 'bg-[#005c4b] text-[#e9edef] rounded-lg rounded-tr-none'
                                : 'bg-[#202c33] text-[#e9edef] rounded-lg rounded-tl-none'
                            }`}
                          >
                            {!isMine && (
                              <p className="text-[11px] font-semibold text-[#00a884] mb-0.5">
                                {msg.senderName || 'Équipe Sonora'}
                              </p>
                            )}
                            <p className="whitespace-pre-wrap break-words pr-12">{msg.body}</p>
                            <div className="flex items-center justify-end gap-1 -mt-1 text-[10px] text-[#8696a0]">
                              <span>{formatDateTime(msg.createdAt)}</span>
                              {isMine && (
                                <CheckCheck
                                  className={`w-3.5 h-3.5 ${
                                    msg.readByAdmin ? 'text-[#53bdeb]' : 'text-[#8696a0]'
                                  }`}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>
                <form
                  onSubmit={handleLegacySupportSend}
                  className="px-3 py-2.5 bg-[#202c33] border-t border-[#2a3942] flex items-center gap-2.5 shrink-0"
                >
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={1200}
                    placeholder="Taper un message pour l’équipe Sonora..."
                    className="flex-1 px-4 py-2.5 rounded-lg bg-[#2a3942] text-sm text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !text.trim()}
                    aria-label="Envoyer le message"
                    className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#06cf9c] text-[#0b141a] flex items-center justify-center cursor-pointer disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DIRECT & ARTIST CONVERSATIONS (SONORA_MESSAGING_CENTER) */}
      {tab === 'direct' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Conversation List */}
          <aside className="lg:col-span-4 sonora-panel-framed p-4 flex flex-col gap-3 max-h-[600px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-white">Conversations ({myConversations.length})</h2>
              {myBlocks.length > 0 && (
                <span className="text-[10px] font-semibold text-rose-300">{myBlocks.length} bloqué(s)</span>
              )}
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {myConversations.length === 0 ? (
                <div className="text-center py-8 space-y-2">
                  <p className="text-xs text-zinc-400">Aucune conversation privée pour le moment.</p>
                  {onCreateConversation && (
                    <button
                      type="button"
                      onClick={() => setShowNewConvModal(true)}
                      className="text-xs font-bold text-[#1DB954] hover:underline cursor-pointer"
                    >
                      Écrire à un artiste
                    </button>
                  )}
                </div>
              ) : (
                myConversations.map((conv) => {
                  const { otherUid, otherName } = getOtherParticipant(conv);
                  const unread = currentUid ? Number(conv.unreadBy?.[currentUid]) || 0 : 0;
                  const blocked = isUserBlocked(otherUid);
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setActiveConvId(conv.id)}
                      className={`w-full text-left rounded-2xl p-3 border transition-all cursor-pointer ${
                        activeConvId === conv.id
                          ? 'bg-[#1DB954]/15 border-[#1DB954]'
                          : 'bg-black/35 border-[#2C2050] hover:border-purple-400/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-white truncate flex items-center gap-1.5">
                          {otherName}
                          {blocked && <Ban className="w-3 h-3 text-rose-400" />}
                        </p>
                        {unread > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                            {unread}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {conv.lastMessagePreview || 'Conversation ouverte'}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-1">{formatDateTime(conv.updatedAt)}</p>
                    </button>
                  );
                })
              )}
            </div>

            {myBlocks.length > 0 && onUnblockUser && (
              <div className="border-t border-[#2C2050] pt-3 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Utilisateurs bloqués
                </p>
                {myBlocks.map((b) => (
                  <div key={b.id} className="flex items-center justify-between text-xs text-zinc-300 bg-black/30 px-2.5 py-1.5 rounded-lg">
                    <span className="truncate">{b.blockedName}</span>
                    <button
                      type="button"
                      onClick={() => onUnblockUser(b.blockedUid)}
                      className="text-[10px] font-bold text-[#1DB954] hover:underline cursor-pointer"
                    >
                      Débloquer
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>

          {/* Active Private Chat Thread */}
          <section className="lg:col-span-8 rounded-2xl overflow-hidden border border-[#222d34] bg-[#0b141a] flex flex-col h-[600px]">
            {!activeConv ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <Lock className="w-10 h-10 text-[#1DB954]/60" />
                <p className="text-sm font-bold text-white">Sélectionnez une conversation privée</p>
                <p className="text-xs text-zinc-400 max-w-sm">
                  Vos messages privés ne sont visibles que par les participants autorisés de chaque conversation.
                </p>
              </div>
            ) : (
              (() => {
                const { otherUid, otherName } = getOtherParticipant(activeConv);
                const blocked = isUserBlocked(otherUid);
                return (
                  <>
                    <div className="px-4 py-3 bg-[#202c33] border-b border-[#2a3942] flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{otherName}</p>
                        <p className="text-[10px] text-[#00a884] flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Conversation privée · {activeConv.conversationStatus}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {onReportConversation && (
                          <button
                            type="button"
                            onClick={() =>
                              setReportTarget({
                                convId: activeConv.id,
                                reportedUid: otherUid,
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-bold cursor-pointer"
                          >
                            <Flag className="w-3 h-3" /> Signaler
                          </button>
                        )}
                        {onBlockUser && onUnblockUser && (
                          <button
                            type="button"
                            onClick={() =>
                              blocked ? onUnblockUser(otherUid) : onBlockUser(otherUid, otherName)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[11px] font-bold cursor-pointer"
                          >
                            {blocked ? (
                              <>
                                <UserCheck className="w-3 h-3" /> Débloquer
                              </>
                            ) : (
                              <>
                                <Ban className="w-3 h-3" /> Bloquer
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto sonora-scroll wa-chat-bg px-4 py-4 space-y-2.5">
                      {activeConvMsgs.map((m) => {
                        const isMine = m.senderId === currentUid;
                        return (
                          <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                            <div
                              className={`group max-w-[82%] px-3.5 py-2 text-sm text-[#e9edef] shadow-sm space-y-0.5 ${
                                isMine ? 'bg-[#005c4b] rounded-xl rounded-tr-none' : 'bg-[#202c33] rounded-xl rounded-tl-none'
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words">{m.messageContent}</p>
                              <div className="flex items-center justify-end gap-1.5 text-[10px] text-[#8696a0]">
                                {!isMine && onReportConversation && (
                                  <button
                                    type="button"
                                    title="Signaler ce message"
                                    onClick={() =>
                                      setReportTarget({
                                        convId: activeConv.id,
                                        msgId: m.id,
                                        reportedUid: m.senderId,
                                      })
                                    }
                                    className="opacity-0 group-hover:opacity-100 hover:text-amber-300 cursor-pointer"
                                  >
                                    <Flag className="w-2.5 h-2.5" />
                                  </button>
                                )}
                                <span>{formatDateTime(m.createdAt)}</span>
                                {isMine && (
                                  <CheckCheck
                                    className={`w-3.5 h-3.5 ${
                                      m.messageStatus === 'read' ? 'text-[#53bdeb]' : 'text-[#8696a0]'
                                    }`}
                                  />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={bottomRef} />
                    </div>

                    <form
                      onSubmit={handleDirectSend}
                      className="px-3 py-2.5 bg-[#202c33] border-t border-[#2a3942] flex items-center gap-2.5"
                    >
                      <input
                        value={text}
                        disabled={blocked}
                        onChange={(e) => setText(e.target.value)}
                        maxLength={1800}
                        placeholder={blocked ? 'Utilisateur bloqué' : 'Écrire un message privé...'}
                        className="flex-1 px-4 py-2.5 rounded-lg bg-[#2a3942] text-sm text-white placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884] disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={sending || blocked || !text.trim()}
                        className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#06cf9c] text-[#0b141a] flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </>
                );
              })()
            )}
          </section>
        </div>
      )}

      {/* TAB 3: NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="sonora-panel-framed p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#FFB800]" />
              Notifications de messagerie ({myNotifications.length})
            </h2>
          </div>
          {myNotifications.length === 0 ? (
            <p className="text-xs text-zinc-400 py-8 text-center">
              Vous n’avez aucune nouvelle notification pour le moment.
            </p>
          ) : (
            <div className="space-y-2">
              {myNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
                    n.isRead ? 'bg-black/25 border-[#2C2050]' : 'bg-[#1DB954]/10 border-[#1DB954]/50'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-bold text-white">{n.title}</p>
                    <p className="text-xs text-zinc-300">{n.body}</p>
                    <p className="text-[10px] text-zinc-500">{formatDateTime(n.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {n.conversationId && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!n.isRead && onMarkNotificationRead) void onMarkNotificationRead(n.id);
                          setActiveConvId(n.conversationId || null);
                          setTab('direct');
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-[#1DB954] text-black text-xs font-extrabold cursor-pointer"
                      >
                        Ouvrir
                      </button>
                    )}
                    {!n.isRead && onMarkNotificationRead && (
                      <button
                        type="button"
                        onClick={() => void onMarkNotificationRead(n.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Lu
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* New Private Conversation Modal */}
      {showNewConvModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleStartNewConversation}
            className="w-full max-w-md rounded-3xl bg-[#130E24] border-2 border-[#2F2358] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">Écrire un message privé</h3>
              <button type="button" onClick={() => setShowNewConvModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-zinc-300">Choisir un artiste</span>
              <select
                required
                value={targetArtistId}
                onChange={(e) => setTargetArtistId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0816] border border-[#2C2050] text-white"
              >
                <option value="">Sélectionner...</option>
                {artists
                  .filter((a) => (a.ownerUid || a.id) !== currentUid)
                  .map((a) => {
                    const setting = artistMessagingSettings.find((s) => s.artistUid === (a.ownerUid || a.id));
                    const suffix =
                      setting?.acceptFrom === 'none'
                        ? ' (messages fermés)'
                        : setting?.acceptFrom === 'followers'
                          ? ' (abonnés uniquement)'
                          : '';
                    return (
                      <option key={a.id} value={a.id}>
                        {a.name}
                        {suffix}
                      </option>
                    );
                  })}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-zinc-300">Votre message</span>
              <textarea
                required
                rows={3}
                value={newConvFirstMsg}
                onChange={(e) => setNewConvFirstMsg(e.target.value)}
                maxLength={1500}
                placeholder="Bonjour, j’adore votre musique..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0816] border border-[#2C2050] text-white resize-none"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewConvModal(false)} className="px-4 py-2 rounded-full bg-zinc-800 text-xs font-bold text-white cursor-pointer">
                Annuler
              </button>
              <button type="submit" disabled={sending} className="btn-spotify !min-h-[38px] !px-5 !text-xs">
                Envoyer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md rounded-3xl bg-[#130E24] border-2 border-amber-500/50 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Flag className="w-4 h-4 text-amber-400" />
                Signaler {reportTarget.msgId ? 'ce message' : 'cette conversation'}
              </h3>
              <button type="button" onClick={() => setReportTarget(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Votre signalement sera transmis à l’équipe de modération selon la procédure sécurisée de Sonora.
            </p>
            <textarea
              required
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              maxLength={580}
              placeholder="Expliquez la raison du signalement (spam, harcèlement, arnaque...)..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0816] border border-[#2C2050] text-sm text-white resize-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReportTarget(null)} className="px-4 py-2 rounded-full bg-zinc-800 text-xs font-bold text-white cursor-pointer">
                Annuler
              </button>
              <button type="submit" disabled={sending || !reportReason.trim()} className="px-5 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-black text-xs font-black cursor-pointer">
                Envoyer le signalement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
