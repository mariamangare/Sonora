import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  LifeBuoy,
  Lock,
  MessageSquare,
  Send,
  ShieldAlert,
  StickyNote,
  UserCheck,
} from 'lucide-react';
import {
  ChatMessageRecord,
  ConversationRecord,
  MessageReportRecord,
  SupportTicket,
  SupportTicketCategory,
  SupportTicketStatus,
} from '../types';

interface AdminSupportInboxPanelProps {
  tickets: SupportTicket[];
  messageReports: MessageReportRecord[];
  conversations: ConversationRecord[];
  chatMessages: ChatMessageRecord[];
  actorEmail: string;
  onUpdateTicket: (
    ticket: SupportTicket,
    patch: Partial<SupportTicket>,
    auditSummary: string
  ) => Promise<void>;
  onReplyTicket: (ticket: SupportTicket, body: string) => Promise<void>;
  onAddInternalNote: (ticket: SupportTicket, note: string) => Promise<void>;
  onAuditOpenReportedConversation: (convId: string, reportId: string) => Promise<void>;
  onUpdateReportStatus: (
    report: MessageReportRecord,
    status: MessageReportRecord['status'],
    adminNote: string
  ) => Promise<void>;
}

const CATEGORIES: { id: SupportTicketCategory; label: string }[] = [
  { id: 'general', label: 'Questions générales' },
  { id: 'technical', label: 'Problèmes techniques' },
  { id: 'claim', label: 'Contestations' },
  { id: 'content_report', label: 'Signalements de contenus' },
  { id: 'account', label: 'Comptes' },
  { id: 'payment', label: 'Paiements' },
  { id: 'assistance', label: 'Assistance' },
  { id: 'subscription', label: 'Abonnements' },
  { id: 'impersonation', label: 'Usurpation' },
  { id: 'abuse', label: 'Abus' },
  { id: 'moderation_appeal', label: 'Appel modération' },
];

const STATUSES: { id: SupportTicketStatus; label: string }[] = [
  { id: 'NEW', label: 'NEW · Nouveau' },
  { id: 'ASSIGNED', label: 'ASSIGNED · Attribué' },
  { id: 'IN_PROGRESS', label: 'IN_PROGRESS · En cours' },
  { id: 'WAITING_FOR_USER', label: 'WAITING_FOR_USER · Attente utilisateur' },
  { id: 'RESOLVED', label: 'RESOLVED · Résolu' },
  { id: 'CLOSED', label: 'CLOSED · Clôturé' },
];

const DEPARTMENTS = [
  'Support général',
  'Technique & Plateforme',
  'Paiements & Finance',
  'Modération & Sécurité',
  'Artistes & Droits',
  'Direction',
];

export const AdminSupportInboxPanel: React.FC<AdminSupportInboxPanelProps> = ({
  tickets,
  messageReports,
  conversations,
  chatMessages,
  actorEmail,
  onUpdateTicket,
  onReplyTicket,
  onAddInternalNote,
  onAuditOpenReportedConversation,
  onUpdateReportStatus,
}) => {
  const [subTab, setSubTab] = useState<'inbox' | 'reports'>('inbox');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [assignInput, setAssignInput] = useState('');
  const [openedReportConvId, setOpenedReportConvId] = useState<string | null>(null);
  const [reportAdminNote, setReportAdminNote] = useState('');
  const [busy, setBusy] = useState(false);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (catFilter !== 'ALL' && t.category !== catFilter) return false;
      return true;
    });
  }, [tickets, statusFilter, catFilter]);

  const activeTicket = useMemo(
    () => filteredTickets.find((t) => t.id === selectedTicketId) || filteredTickets[0] || null,
    [filteredTickets, selectedTicketId]
  );

  const openedConv = useMemo(
    () => conversations.find((c) => c.id === openedReportConvId) || null,
    [conversations, openedReportConvId]
  );

  const openedConvMessages = useMemo(
    () =>
      openedReportConvId
        ? chatMessages.filter((m) => m.conversationId === openedReportConvId)
        : [],
    [chatMessages, openedReportConvId]
  );

  const handleOpenReported = async (report: MessageReportRecord) => {
    await onAuditOpenReportedConversation(report.conversationId, report.id);
    setOpenedReportConvId(report.conversationId);
    setReportAdminNote(report.adminNote || '');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-[#1DB954]" />
            SONORA_ADMIN_SUPPORT_INBOX
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Gestion des demandes utilisateurs, notes internes, transferts de service et signalements sécurisés (journalisés).
          </p>
        </div>
        <div className="inline-flex p-1 rounded-full bg-zinc-900 border border-zinc-800">
          <button
            type="button"
            onClick={() => setSubTab('inbox')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              subTab === 'inbox' ? 'bg-white text-black' : 'text-zinc-300 hover:text-white'
            }`}
          >
            Boîte Support ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('reports')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              subTab === 'reports' ? 'bg-amber-400 text-black' : 'text-zinc-300 hover:text-white'
            }`}
          >
            Signalements ({messageReports.length})
          </button>
        </div>
      </div>

      {subTab === 'inbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Ticket list */}
          <div className="lg:col-span-5 sonora-panel-framed p-4 space-y-3 max-h-[680px] flex flex-col">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="ALL">Tous statuts</option>
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="ALL">Toutes catégories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredTickets.length === 0 ? (
                <p className="text-xs text-zinc-400 py-10 text-center">Aucune demande pour ces filtres.</p>
              ) : (
                filteredTickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedTicketId(t.id);
                      setAssignInput(t.assignedEmail || actorEmail);
                    }}
                    className={`w-full text-left rounded-xl p-3 border cursor-pointer transition-all space-y-1 ${
                      activeTicket?.id === t.id
                        ? 'bg-[#1DB954]/15 border-[#1DB954]'
                        : 'bg-black/35 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-white truncate">{t.subject}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-amber-200 shrink-0">
                        {t.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {t.userName} ({t.userEmail})
                    </p>
                    <p className="text-[10px] text-emerald-300/80">
                      {CATEGORIES.find((c) => c.id === t.category)?.label || t.category}
                      {t.department ? ` · ${t.department}` : ''}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Ticket detail & admin controls */}
          <div className="lg:col-span-7 sonora-panel-framed p-5 space-y-4">
            {!activeTicket ? (
              <div className="py-16 text-center text-sm text-zinc-400">
                Sélectionnez une demande dans la liste.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                  <div className="space-y-0.5">
                    <h3 className="text-base font-black text-white">{activeTicket.subject}</h3>
                    <p className="text-xs text-zinc-400">
                      De <strong className="text-zinc-200">{activeTicket.userName}</strong> ({activeTicket.userEmail})
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onUpdateTicket(
                          activeTicket,
                          { status: 'CLOSED' },
                          `Demande clôturée (${activeTicket.id})`
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1DB954]" />
                    Clôturer
                  </button>
                </div>

                {/* Admin classification controls */}
                <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                  <label className="space-y-1">
                    <span className="text-zinc-400 font-semibold">Statut</span>
                    <select
                      value={activeTicket.status}
                      onChange={(e) =>
                        onUpdateTicket(
                          activeTicket,
                          { status: e.target.value as SupportTicketStatus },
                          `Statut ticket ${activeTicket.id} -> ${e.target.value}`
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                    >
                      {STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-zinc-400 font-semibold">Catégorie</span>
                    <select
                      value={activeTicket.category}
                      onChange={(e) =>
                        onUpdateTicket(
                          activeTicket,
                          { category: e.target.value as SupportTicketCategory },
                          `Catégorie ticket ${activeTicket.id} -> ${e.target.value}`
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-zinc-400 font-semibold">Service (transfert)</span>
                    <select
                      value={activeTicket.department || 'Support général'}
                      onChange={(e) =>
                        onUpdateTicket(
                          activeTicket,
                          { department: e.target.value },
                          `Ticket ${activeTicket.id} transféré vers ${e.target.value}`
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Assign responsible */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    value={assignInput}
                    onChange={(e) => setAssignInput(e.target.value)}
                    placeholder={activeTicket.assignedEmail || actorEmail}
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTicket(
                        activeTicket,
                        { assignedEmail: (assignInput || actorEmail).trim(), status: 'ASSIGNED' },
                        `Ticket ${activeTicket.id} attribué à ${(assignInput || actorEmail).trim()}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-600/30 border border-purple-400/50 text-purple-100 font-bold cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Attribuer
                  </button>
                </div>

                {/* Conversation History */}
                <div className="rounded-xl bg-black/40 border border-zinc-800 p-3.5 space-y-2.5 max-h-[200px] overflow-y-auto text-xs">
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                    <p className="text-[10px] font-bold text-zinc-400 mb-0.5">Message initial</p>
                    <p className="text-zinc-100 whitespace-pre-wrap">{activeTicket.description}</p>
                  </div>
                  {activeTicket.replies.map((r, i) => (
                    <div
                      key={i}
                      className={`p-2.5 rounded-lg border ${
                        r.senderRole === 'admin'
                          ? 'bg-[#1DB954]/10 border-[#1DB954]/40'
                          : 'bg-zinc-900 border-zinc-800'
                      }`}
                    >
                      <p className="text-[10px] font-bold text-[#86efac]">
                        {r.senderName} ({r.senderRole === 'admin' ? 'Équipe Sonora' : 'Utilisateur'})
                      </p>
                      <p className="text-zinc-100 whitespace-pre-wrap mt-0.5">{r.body}</p>
                    </div>
                  ))}
                </div>

                {/* Reply to user */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!replyText.trim()) return;
                    setBusy(true);
                    try {
                      await onReplyTicket(activeTicket, replyText.trim());
                      setReplyText('');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Répondre à l’utilisateur..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                  />
                  <button type="submit" disabled={busy || !replyText.trim()} className="btn-spotify !min-h-[40px] !px-4 !text-xs">
                    <Send className="w-3.5 h-3.5" /> Répondre
                  </button>
                </form>

                {/* Internal notes (strictly admin-only) */}
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-2 text-xs">
                  <p className="font-bold text-amber-200 flex items-center gap-1.5">
                    <StickyNote className="w-3.5 h-3.5" />
                    Notes internes (jamais visibles par l’utilisateur)
                  </p>
                  {(activeTicket.internalNotes || []).map((n, i) => (
                    <p key={i} className="text-[11px] text-amber-100/85 bg-black/30 px-2.5 py-1.5 rounded-lg">
                      <strong>{n.authorEmail} :</strong> {n.note}
                    </p>
                  ))}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!noteText.trim()) return;
                      await onAddInternalNote(activeTicket, noteText.trim());
                      setNoteText('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Ajouter une note interne..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded-lg bg-amber-500/25 border border-amber-400/50 text-amber-100 font-bold cursor-pointer">
                      Ajouter
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {subTab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 sonora-panel-framed p-4 space-y-3">
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-100">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                Confidentialité : seules les conversations signalées peuvent être consultées ici, et chaque ouverture est inscrite dans le journal d’audit.
              </span>
            </div>
            {messageReports.length === 0 ? (
              <p className="text-xs text-zinc-400 py-8 text-center">Aucun signalement en attente.</p>
            ) : (
              messageReports.map((rep) => (
                <div key={rep.id} className="rounded-xl bg-black/40 border border-zinc-800 p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-200 flex items-center gap-1">
                      <Flag className="w-3 h-3" /> {rep.reporterName}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-white">
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-zinc-200">{rep.reason}</p>
                  <button
                    type="button"
                    onClick={() => handleOpenReported(rep)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600/45 border border-purple-400/50 text-purple-100 font-bold cursor-pointer"
                  >
                    <Lock className="w-3 h-3" /> Ouvrir la conversation signalée (journalisé)
                  </button>
                  <div className="flex gap-1.5 pt-1">
                    {(['IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateReportStatus(rep, st, reportAdminNote)}
                        className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-white cursor-pointer"
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-7 sonora-panel-framed p-5 space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-300" />
              Preuve de conversation signalée
            </h3>
            {!openedConv ? (
              <p className="text-xs text-zinc-400 py-14 text-center">
                Cliquez sur « Ouvrir la conversation signalée » à gauche pour consulter l’échange concerné (accès journalisé).
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {openedConvMessages.map((m) => (
                  <div key={m.id} className="rounded-xl bg-black/45 border border-zinc-800 p-3 text-xs space-y-1">
                    <p className="font-bold text-emerald-300">{m.senderName}</p>
                    <p className="text-zinc-100 whitespace-pre-wrap">{m.messageContent}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
