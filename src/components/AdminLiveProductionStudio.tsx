import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Ban,
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MessageSquare,
  MicOff,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AiCatalogAgent,
  LiveChatMessage,
  LiveModerationLog,
  LiveMusicRightEntry,
  LiveSequenceItem,
  LiveSequenceStatus,
  LiveShow,
  LiveShowStatus,
  SonoraAsset,
  SponsorAd,
  Track,
} from '../types';
import { audioEngine } from '../utils/audioEngine';

interface AdminLiveProductionStudioProps {
  actorEmail: string;
  shows: LiveShow[];
  chatMessages: LiveChatMessage[];
  moderationLogs: LiveModerationLog[];
  tracks: Track[];
  sonoraAssets: SonoraAsset[];
  sponsors: SponsorAd[];
  aiAgents: AiCatalogAgent[];
  onSaveShow: (show: Omit<LiveShow, 'updatedAt'>) => Promise<void>;
  onDeleteShow: (showId: string) => Promise<void>;
  onPostOfficialChat: (showId: string, body: string) => Promise<void>;
  onToggleHideChat: (msg: LiveChatMessage) => Promise<void>;
  onBlockChatUser: (show: LiveShow, uid: string, label: string) => Promise<void>;
  onLogModeration: (showId: string, action: string, targetId: string, summary: string) => Promise<void>;
}

const SHOW_STATUS_LABELS: Record<LiveShowStatus, string> = {
  UPCOMING: 'À venir',
  PREPARING: 'En préparation',
  LIVE: 'EN DIRECT',
  INTERRUPTED: 'Interrompu',
  ENDED: 'Terminé',
  REPLAY_AVAILABLE: 'Rediffusion disponible',
};

const SEQ_STATUS_LABELS: Record<LiveSequenceStatus, string> = {
  draft: 'Brouillon',
  ready: 'Prêt',
  live: 'En cours',
  completed: 'Terminé',
  blocked: 'Bloqué',
};

const isHttpsUrl = (url?: string) => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

export const AdminLiveProductionStudio: React.FC<AdminLiveProductionStudioProps> = ({
  actorEmail,
  shows,
  chatMessages,
  moderationLogs,
  tracks,
  sonoraAssets,
  sponsors,
  aiAgents,
  onSaveShow,
  onDeleteShow,
  onPostOfficialChat,
  onToggleHideChat,
  onBlockChatUser,
  onLogModeration,
}) => {
  const [selectedShowId, setSelectedShowId] = useState<string>(shows[0]?.id || '');
  const [subTab, setSubTab] = useState<'scenario' | 'music' | 'regie' | 'chat'>('scenario');
  const [busy, setBusy] = useState(false);

  // Create show form
  const [showNewForm, setShowNewForm] = useState(shows.length === 0);
  const [newTitle, setNewTitle] = useState('');
  const [newTheme, setNewTheme] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newScheduled, setNewScheduled] = useState('');

  // Sequence form
  const [seqTitle, setSeqTitle] = useState('');
  const [seqDuration, setSeqDuration] = useState('10');
  const [seqPresenter, setSeqPresenter] = useState('');
  const [seqNotes, setSeqNotes] = useState('');
  const [seqAssetId, setSeqAssetId] = useState('');
  const [seqTrackId, setSeqTrackId] = useState('');

  // Music library preview
  const [trackQuery, setTrackQuery] = useState('');
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  // Official chat announcement
  const [officialMsg, setOfficialMsg] = useState('');

  // AI Live Assist
  const [aiBusy, setAiBusy] = useState(false);
  const [aiReply, setAiReply] = useState('');
  const [aiError, setAiError] = useState('');

  const activeShow = useMemo(
    () => shows.find((s) => s.id === selectedShowId) || shows[0] || null,
    [shows, selectedShowId]
  );

  const activeShowMessages = useMemo(
    () => (activeShow ? chatMessages.filter((m) => m.showId === activeShow.id) : []),
    [chatMessages, activeShow]
  );

  const activeShowLogs = useMemo(
    () => (activeShow ? moderationLogs.filter((l) => l.showId === activeShow.id) : []),
    [moderationLogs, activeShow]
  );

  const filteredTracks = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artistName.toLowerCase().includes(q) ||
        (t.genre || '').toLowerCase().includes(q)
    );
  }, [tracks, trackQuery]);

  const persistShow = async (next: LiveShow) => {
    setBusy(true);
    try {
      const { updatedAt: _omit, ...rest } = next;
      await onSaveShow(rest);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateShow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 2) return;
    const id = `live_${Date.now()}`;
    setBusy(true);
    try {
      await onSaveShow({
        id,
        title: newTitle.trim().slice(0, 160),
        theme: newTheme.trim().slice(0, 160),
        description: newDesc.trim().slice(0, 2000),
        ...(newScheduled ? { scheduledFor: newScheduled } : {}),
        streamKind: 'none',
        conductor: '',
        presenters: [],
        speakers: [],
        guestArtists: [],
        authorizedAiAgents: aiAgents.filter((a) => a.enabled).slice(0, 3).map((a) => a.name),
        interruptedAiAgents: [],
        mutedAiAgents: [],
        chatEnabled: true,
        chatSuspended: false,
        liveChatBlockedUids: [],
        status: 'PREPARING',
        conductorValidated: false,
        sponsorIds: [],
        volume: 0.85,
        muted: false,
        sequences: [],
        playlistTrackIds: [],
        musicRights: [],
        previewIssues: [],
        createdByEmail: actorEmail,
      });
      setSelectedShowId(id);
      setNewTitle('');
      setNewTheme('');
      setNewDesc('');
      setNewScheduled('');
      setShowNewForm(false);
    } finally {
      setBusy(false);
    }
  };

  const handleAddSequence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShow || !seqTitle.trim()) return;
    if (activeShow.conductorValidated) return;
    const nextOrder = activeShow.sequences.length + 1;
    const newSeq: LiveSequenceItem = {
      sequence_id: `seq_${Date.now()}`,
      sequence_order: nextOrder,
      sequence_title: seqTitle.trim().slice(0, 140),
      sequence_duration: Math.max(1, Number(seqDuration) || 5),
      sequence_status: 'ready',
      ...(seqPresenter.trim() ? { presenter: seqPresenter.trim().slice(0, 100) } : {}),
      ...(seqNotes.trim() ? { notes: seqNotes.trim().slice(0, 400) } : {}),
      linkedAssetIds: seqAssetId ? [seqAssetId] : [],
      linkedTrackIds: seqTrackId ? [seqTrackId] : [],
      linkedSponsorIds: [],
    };
    await persistShow({ ...activeShow, sequences: [...activeShow.sequences, newSeq] });
    setSeqTitle('');
    setSeqNotes('');
    setSeqPresenter('');
    setSeqAssetId('');
    setSeqTrackId('');
  };

  const handleMoveSequence = async (idx: number, delta: -1 | 1) => {
    if (!activeShow || activeShow.conductorValidated) return;
    const target = idx + delta;
    if (target < 0 || target >= activeShow.sequences.length) return;
    const list = [...activeShow.sequences];
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    const reordered = list.map((s, i) => ({ ...s, sequence_order: i + 1 }));
    await persistShow({ ...activeShow, sequences: reordered });
  };

  const handleDeleteSequence = async (seqId: string) => {
    if (!activeShow || activeShow.conductorValidated) return;
    const reordered = activeShow.sequences
      .filter((s) => s.sequence_id !== seqId)
      .map((s, i) => ({ ...s, sequence_order: i + 1 }));
    await persistShow({ ...activeShow, sequences: reordered });
  };

  const handleToggleTrackInShow = async (track: Track) => {
    if (!activeShow) return;
    const exists = activeShow.playlistTrackIds.includes(track.id);
    if (exists) {
      await persistShow({
        ...activeShow,
        playlistTrackIds: activeShow.playlistTrackIds.filter((id) => id !== track.id),
      });
      return;
    }
    const existingRight = activeShow.musicRights.find((r) => r.trackId === track.id);
    const nextRights = existingRight
      ? activeShow.musicRights
      : [
          ...activeShow.musicRights,
          {
            trackId: track.id,
            trackTitle: track.title,
            artistName: track.artistName,
            broadcastAllowed: false,
            excerptAllowed: false,
            replayAllowed: false,
            commercialUseAllowed: false,
            rightsNote: 'En attente de vérification manuelle des droits.',
          } satisfies LiveMusicRightEntry,
        ];
    await persistShow({
      ...activeShow,
      playlistTrackIds: [...activeShow.playlistTrackIds, track.id],
      musicRights: nextRights,
    });
  };

  const handleUpdateRight = async (
    trackId: string,
    patch: Partial<LiveMusicRightEntry>
  ) => {
    if (!activeShow) return;
    const nextRights = activeShow.musicRights.map((r) =>
      r.trackId === trackId
        ? {
            ...r,
            ...patch,
            verifiedByEmail: actorEmail,
            verifiedAt: new Date().toISOString(),
          }
        : r
    );
    await persistShow({ ...activeShow, musicRights: nextRights });
    await onLogModeration(
      activeShow.id,
      'RIGHTS_UPDATE',
      trackId,
      `Autorisations de diffusion mises à jour par ${actorEmail}.`
    );
  };

  const handlePlayPreview = (track: Track) => {
    if (!activeShow) return;
    if (previewTrackId === track.id && previewPlaying) {
      audioEngine.stop();
      setPreviewPlaying(false);
      return;
    }
    audioEngine.setVolume(activeShow.muted ? 0 : activeShow.volume);
    audioEngine.start(track.synthPreset, track.bpm || 104);
    setPreviewTrackId(track.id);
    setPreviewPlaying(true);
  };

  const handleStopPreview = () => {
    audioEngine.stop();
    setPreviewPlaying(false);
  };

  const runPreviewAudit = async () => {
    if (!activeShow) return;
    const issues: string[] = [];
    if (!activeShow.title.trim()) issues.push('Titre d’émission manquant.');
    if (activeShow.sequences.length === 0) {
      issues.push('Aucune séquence définie dans le conducteur.');
    }
    const unverifiedTracks = activeShow.playlistTrackIds.filter((tid) => {
      const r = activeShow.musicRights.find((m) => m.trackId === tid);
      return !r || !r.broadcastAllowed;
    });
    if (unverifiedTracks.length > 0) {
      issues.push(
        `${unverifiedTracks.length} piste(s) musicale(s) sans autorisation de diffusion vérifiée (bloquée(s) pour le direct).`
      );
    }
    const missingAssets = activeShow.sequences.flatMap((s) =>
      s.linkedAssetIds.filter((aid) => !sonoraAssets.some((a) => a.id === aid))
    );
    if (missingAssets.length > 0) {
      issues.push(`${missingAssets.length} média(s) lié(s) introuvable(s) dans la Bibliothèque.`);
    }
    if (activeShow.streamKind !== 'none' && !isHttpsUrl(activeShow.streamUrl)) {
      issues.push('URL de flux HTTPS invalide ou manquante pour la diffusion réelle.');
    }
    if (activeShow.streamKind === 'none') {
      issues.push(
        'Aucun serveur de flux réel configuré (HLS/MP4/Audio). Une émission marquée LIVE nécessite un flux réel fonctionnel.'
      );
    }
    await persistShow({
      ...activeShow,
      previewCheckedAt: new Date().toISOString(),
      previewIssues: issues,
    });
  };

  const handleChangeShowStatus = async (nextStatus: LiveShowStatus) => {
    if (!activeShow) return;
    if (nextStatus === 'LIVE') {
      if (activeShow.streamKind === 'none' || !isHttpsUrl(activeShow.streamUrl)) {
        await runPreviewAudit();
        return;
      }
      const blockedCount = activeShow.playlistTrackIds.filter((tid) => {
        const r = activeShow.musicRights.find((m) => m.trackId === tid);
        return !r || !r.broadcastAllowed;
      }).length;
      if (blockedCount > 0) {
        await runPreviewAudit();
        return;
      }
    }
    if (nextStatus === 'REPLAY_AVAILABLE') {
      const replayBlocked = activeShow.playlistTrackIds.some((tid) => {
        const r = activeShow.musicRights.find((m) => m.trackId === tid);
        return !r || !r.replayAllowed;
      });
      if (replayBlocked || !isHttpsUrl(activeShow.replayUrl || activeShow.streamUrl)) {
        await runPreviewAudit();
        return;
      }
    }
    await persistShow({ ...activeShow, status: nextStatus });
    await onLogModeration(
      activeShow.id,
      `STATUS_${nextStatus}`,
      activeShow.id,
      `Statut régie changé vers ${SHOW_STATUS_LABELS[nextStatus]}.`
    );
  };

  const handleAiAssist = async (
    task: 'propose_sequences' | 'prepare_announcement' | 'audit_missing' | 'post_show_report'
  ) => {
    if (!activeShow) return;
    setAiBusy(true);
    setAiError('');
    try {
      const resp = await fetch('/api/ai/live-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task,
          showSummary: {
            title: activeShow.title,
            theme: activeShow.theme,
            status: activeShow.status,
            sequenceCount: activeShow.sequences.length,
            sequences: activeShow.sequences.map((s) => ({
              order: s.sequence_order,
              title: s.sequence_title,
              durationMin: s.sequence_duration,
            })),
            trackCount: activeShow.playlistTrackIds.length,
            verifiedBroadcastCount: activeShow.musicRights.filter((r) => r.broadcastAllowed).length,
            hasStreamUrl: Boolean(activeShow.streamUrl),
            sponsorCount: activeShow.sponsorIds.length,
          },
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Assistance IA indisponible.');
      }
      setAiReply(data.reply);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erreur IA.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleToggleAgentControl = async (
    agentName: string,
    field: 'interruptedAiAgents' | 'mutedAiAgents'
  ) => {
    if (!activeShow) return;
    const current = activeShow[field] || [];
    const next = current.includes(agentName)
      ? current.filter((n) => n !== agentName)
      : [...current, agentName];
    await persistShow({ ...activeShow, [field]: next });
    await onLogModeration(
      activeShow.id,
      field === 'interruptedAiAgents' ? 'AI_INTERRUPT' : 'AI_MUTE',
      agentName,
      field === 'interruptedAiAgents'
        ? `Agent IA « ${agentName} » ${next.includes(agentName) ? 'interrompu / suspendu' : 'réautorisé'}.`
        : `Voix agent IA « ${agentName} » ${next.includes(agentName) ? 'coupée' : 'rétablie'}.`
    );
  };

  const unverifiedCount = activeShow
    ? activeShow.playlistTrackIds.filter((tid) => {
        const r = activeShow.musicRights.find((m) => m.trackId === tid);
        return !r || !r.broadcastAllowed;
      }).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="sonora-panel-framed p-6 bg-gradient-to-br from-[#191133] via-[#130E24] to-[#0B2219] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-black">
              <Radio className="w-3.5 h-3.5" />
              SON-LIVE-PRODUCTION-004 · Contrôle exclusif du fondateur
            </div>
            <h2 className="text-2xl font-black text-white">Studio de Production Sonora Live</h2>
            <p className="text-xs text-purple-200/75 leading-relaxed">
              Espace centralisé réservé à l’équipe autorisée (aucun salon LIVE personnel n’est créé
              automatiquement pour les utilisateurs). Préparez le conducteur, validez les droits
              musicaux, prévisualisez en privé et pilotez la régie.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="btn-spotify !min-h-[44px] !px-5 !text-xs"
          >
            <Plus className="w-4 h-4" />
            Nouvelle émission
          </button>
        </div>

        {/* Show Selector */}
        {shows.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {shows.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedShowId(s.id)}
                className={`px-4 py-2 min-h-[40px] rounded-full text-xs font-black border-2 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  activeShow?.id === s.id
                    ? 'bg-[#1DB954] text-black border-[#86efac]'
                    : 'bg-black/35 text-purple-100 border-[#2F2358] hover:border-[#8B2DF5]'
                }`}
              >
                {s.status === 'LIVE' ? '● ' : ''}
                {s.title} · {SHOW_STATUS_LABELS[s.status]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Create Show Form */}
      {showNewForm && (
        <form onSubmit={handleCreateShow} className="sonora-panel-framed p-5 space-y-3">
          <h3 className="text-base font-black text-white">Créer une émission officielle Sonora Live</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Titre de l’émission *"
              className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-sm text-white"
            />
            <input
              value={newTheme}
              onChange={(e) => setNewTheme(e.target.value)}
              placeholder="Thème principal"
              className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-sm text-white"
            />
          </div>
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Présentation de l’émission..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-sm text-white"
          />
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="datetime-local"
              value={newScheduled}
              onChange={(e) => setNewScheduled(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
            />
            <button type="submit" disabled={busy} className="btn-spotify !min-h-[42px] !px-6 !text-xs">
              Créer l’émission
            </button>
          </div>
        </form>
      )}

      {activeShow && (
        <>
          {/* Sub-tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'scenario', label: `Scénario & Conducteur (${activeShow.sequences.length})` },
              {
                id: 'music',
                label: `Musique & Droits (${activeShow.playlistTrackIds.length}${unverifiedCount > 0 ? ` · ${unverifiedCount} bloq.` : ''})`,
              },
              { id: 'regie', label: 'Régie, Prévisualisation & IA' },
              { id: 'chat', label: `Chat & Modération (${activeShowMessages.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={
                  subTab === t.id
                    ? 'btn-violet !min-h-[42px] !px-5 !text-xs'
                    : 'btn-studio !min-h-[42px] !px-5 !text-xs'
                }
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* 1. SCENARIO & ORCHESTRATOR */}
          {subTab === 'scenario' && (
            <div className="grid grid-cols-1 xl:grid-cols-[400px_1fr] gap-5">
              <div className="sonora-panel-framed p-5 space-y-3 h-fit">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white">Ajouter une séquence</h3>
                  <button
                    type="button"
                    onClick={() =>
                      persistShow({
                        ...activeShow,
                        conductorValidated: !activeShow.conductorValidated,
                      })
                    }
                    className={`px-3 py-1 rounded-full text-[11px] font-black border cursor-pointer ${
                      activeShow.conductorValidated
                        ? 'bg-[#1DB954]/20 border-[#1DB954] text-[#86efac]'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                    }`}
                  >
                    <Lock className="w-3 h-3 inline mr-1" />
                    {activeShow.conductorValidated ? 'Conducteur verrouillé' : 'Verrouiller'}
                  </button>
                </div>

                <form onSubmit={handleAddSequence} className="space-y-2.5">
                  <input
                    required
                    disabled={activeShow.conductorValidated}
                    value={seqTitle}
                    onChange={(e) => setSeqTitle(e.target.value)}
                    placeholder="Titre de la séquence *"
                    className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white disabled:opacity-50"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      max={240}
                      disabled={activeShow.conductorValidated}
                      value={seqDuration}
                      onChange={(e) => setSeqDuration(e.target.value)}
                      placeholder="Durée (min)"
                      className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                    />
                    <input
                      disabled={activeShow.conductorValidated}
                      value={seqPresenter}
                      onChange={(e) => setSeqPresenter(e.target.value)}
                      placeholder="Présentateur / Invité"
                      className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                    />
                  </div>
                  <select
                    disabled={activeShow.conductorValidated}
                    value={seqAssetId}
                    onChange={(e) => setSeqAssetId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                  >
                    <option value="">Associer un média (Bibliothèque Sonora)</option>
                    {sonoraAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title} ({a.category})
                      </option>
                    ))}
                  </select>
                  <select
                    disabled={activeShow.conductorValidated}
                    value={seqTrackId}
                    onChange={(e) => setSeqTrackId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                  >
                    <option value="">Associer un titre musical (Catalogue)</option>
                    {tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} — {t.artistName}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    disabled={activeShow.conductorValidated}
                    value={seqNotes}
                    onChange={(e) => setSeqNotes(e.target.value)}
                    placeholder="Notes, transition, texte d’annonce..."
                    className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={activeShow.conductorValidated || busy}
                    className="btn-spotify w-full !min-h-[42px] !text-xs disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" /> Ajouter au conducteur
                  </button>
                </form>

                {/* Sponsors association */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <p className="text-[11px] font-black text-purple-200/70">Sponsors de l’émission</p>
                  <div className="flex flex-wrap gap-1.5">
                    {sponsors.map((sp) => {
                      const on = activeShow.sponsorIds.includes(sp.id);
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() =>
                            persistShow({
                              ...activeShow,
                              sponsorIds: on
                                ? activeShow.sponsorIds.filter((id) => id !== sp.id)
                                : [...activeShow.sponsorIds, sp.id],
                            })
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                            on
                              ? 'bg-[#FFB800]/20 border-[#FFB800] text-amber-100'
                              : 'bg-black/30 border-[#2C2050] text-purple-200/60'
                          }`}
                        >
                          {sp.sponsorName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Ordered Sequences */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white">
                    Conducteur ({activeShow.sequences.length} séquences)
                  </h3>
                  <button
                    type="button"
                    onClick={() => onDeleteShow(activeShow.id)}
                    className="text-xs font-bold text-rose-300 hover:text-rose-200 cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Supprimer l’émission
                  </button>
                </div>

                {activeShow.sequences.length === 0 ? (
                  <div className="sonora-panel-framed p-8 text-center text-sm text-purple-200/60">
                    Aucune séquence pour le moment. Ajoutez les étapes de votre émission à gauche.
                  </div>
                ) : (
                  activeShow.sequences.map((seq, idx) => (
                    <article key={seq.sequence_id} className="sonora-card-framed p-4 flex items-start gap-3">
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <span className="w-8 h-8 rounded-full bg-[#8B2DF5]/25 border border-[#A855F7]/60 text-xs font-mono font-black text-white flex items-center justify-center">
                          #{seq.sequence_order}
                        </span>
                        <button
                          type="button"
                          disabled={idx === 0 || activeShow.conductorValidated}
                          onClick={() => handleMoveSequence(idx, -1)}
                          className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeShow.sequences.length - 1 || activeShow.conductorValidated}
                          onClick={() => handleMoveSequence(idx, 1)}
                          className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-black text-white">{seq.sequence_title}</h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-purple-100">
                            {seq.sequence_duration} min · {SEQ_STATUS_LABELS[seq.sequence_status]}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-purple-200/50">
                          id: {seq.sequence_id}
                          {seq.presenter ? ` · Intervenant: ${seq.presenter}` : ''}
                        </p>
                        {seq.notes && <p className="text-xs text-purple-100/80">{seq.notes}</p>}
                        <p className="text-[11px] text-emerald-300/80">
                          {seq.linkedAssetIds.length} média(s) · {seq.linkedTrackIds.length} titre(s)
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={activeShow.conductorValidated}
                        onClick={() => handleDeleteSequence(seq.sequence_id)}
                        className="p-2 rounded-full text-rose-300/80 hover:bg-rose-500/20 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 2. MUSIC LIBRARY & RIGHTS VALIDATOR */}
          {subTab === 'music' && (
            <div className="space-y-5">
              <div className="sonora-panel-framed p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-purple-100">
                  <ShieldCheck className="w-5 h-5 text-[#1DB954] shrink-0" />
                  <span>
                    Aucun achat requis pour préparer l’émission. <strong>Chaque morceau doit
                    avoir ses droits vérifiés manuellement</strong> avant diffusion ou rediffusion.
                    Aucune IA ne peut déclarer de droits inexistants.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      persistShow({ ...activeShow, muted: !activeShow.muted })
                    }
                    className="btn-studio !min-h-[38px] !px-3"
                  >
                    {activeShow.muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-[#1DB954]" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={activeShow.volume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      audioEngine.setVolume(activeShow.muted ? 0 : v);
                      persistShow({ ...activeShow, volume: v });
                    }}
                    className="w-24 accent-[#1DB954]"
                  />
                  <button
                    type="button"
                    onClick={handleStopPreview}
                    className="btn-studio !min-h-[38px] !px-3"
                    title="Stopper l’aperçu"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = tracks.findIndex((t) => t.id === previewTrackId);
                      const next = tracks[(idx + 1) % tracks.length];
                      if (next) handlePlayPreview(next);
                    }}
                    className="btn-studio !min-h-[38px] !px-3"
                    title="Morceau suivant"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Search catalog */}
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-purple-200/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Rechercher un titre, un artiste ou un genre..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#130E24] border-2 border-[#2F2358] text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredTracks.slice(0, 12).map((tr) => {
                  const inShow = activeShow.playlistTrackIds.includes(tr.id);
                  const isPrev = previewTrackId === tr.id && previewPlaying;
                  return (
                    <div
                      key={tr.id}
                      className="sonora-card-framed p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => handlePlayPreview(tr)}
                          className="w-10 h-10 rounded-full bg-[#1DB954] text-black flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          {isPrev ? <Pause className="w-4 h-4 fill-black" /> : <Play className="w-4 h-4 fill-black ml-0.5" />}
                        </button>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{tr.title}</p>
                          <p className="text-[11px] text-purple-200/65 truncate">
                            {tr.artistName} · {tr.genre}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleTrackInShow(tr)}
                        className={
                          inShow
                            ? 'btn-studio !min-h-[36px] !px-3.5 !text-[11px]'
                            : 'btn-spotify !min-h-[36px] !px-3.5 !text-[11px]'
                        }
                      >
                        {inShow ? 'Retirer' : 'Ajouter'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Rights Validator Matrix */}
              {activeShow.musicRights.filter((r) => activeShow.playlistTrackIds.includes(r.trackId)).length > 0 && (
                <div className="sonora-panel-framed p-5 space-y-3">
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Music className="w-4 h-4 text-[#FFB800]" />
                    Validation des droits musicaux (SONORA_LIVE_MUSIC_RIGHTS_VALIDATOR)
                  </h3>
                  <div className="space-y-2.5">
                    {activeShow.musicRights
                      .filter((r) => activeShow.playlistTrackIds.includes(r.trackId))
                      .map((r) => (
                        <div
                          key={r.trackId}
                          className={`rounded-2xl border-2 p-4 space-y-2 ${
                            r.broadcastAllowed
                              ? 'bg-emerald-500/10 border-[#1DB954]/50'
                              : 'bg-rose-500/10 border-rose-400/50'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-black text-white">
                              {r.trackTitle}{' '}
                              <span className="text-xs font-semibold text-purple-200/70">
                                — {r.artistName}
                              </span>
                            </p>
                            <span
                              className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                                r.broadcastAllowed
                                  ? 'bg-[#1DB954]/20 text-[#86efac]'
                                  : 'bg-rose-500/20 text-rose-200'
                              }`}
                            >
                              {r.broadcastAllowed ? '✓ AUTORISÉ EN DIRECT' : '⛔ BLOQUÉ — DROITS NON VÉRIFIÉS'}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-4 text-xs text-purple-100">
                            {[
                              { key: 'broadcastAllowed', label: 'Diffusion live' },
                              { key: 'excerptAllowed', label: 'Extrait' },
                              { key: 'replayAllowed', label: 'Rediffusion' },
                              { key: 'commercialUseAllowed', label: 'Usage commercial' },
                            ].map((opt) => (
                              <label key={opt.key} className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(r[opt.key as keyof LiveMusicRightEntry])}
                                  onChange={(e) =>
                                    handleUpdateRight(r.trackId, { [opt.key]: e.target.checked })
                                  }
                                  className="accent-[#1DB954]"
                                />
                                {opt.label}
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. BROADCAST CONTROL, PREVIEW ENGINE, AI & INFRASTRUCTURE */}
          {subTab === 'regie' && (
            <div className="space-y-5">
              {/* Infrastructure Transparency (§10) */}
              <div className="rounded-2xl border-2 border-amber-400/50 bg-amber-500/10 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-100/90 space-y-1 leading-relaxed">
                  <p className="font-black text-amber-200">
                    Transparence infrastructure (SON-LIVE-PRODUCTION-004 §10)
                  </p>
                  <p>
                    Une émission marquée <strong>LIVE</strong> exige une véritable URL de flux
                    HTTPS (HLS, MP4 ou audio) fournie par une infrastructure de streaming dédiée
                    (ex. Mux, Cloudflare Stream, LiveKit, Icecast). Aucune fausse animation n’est
                    utilisée et aucun service payant n’est imposé sans validation du fondateur.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {/* Control Room */}
                <div className="sonora-panel-framed p-5 space-y-4">
                  <h3 className="text-base font-black text-white">Régie centrale de diffusion</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={activeShow.streamKind}
                      onChange={(e) =>
                        persistShow({
                          ...activeShow,
                          streamKind: e.target.value as LiveShow['streamKind'],
                        })
                      }
                      className="px-3 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs font-bold text-white"
                    >
                      <option value="none">Aucun flux réel configuré</option>
                      <option value="video_hls">Flux vidéo HLS (.m3u8)</option>
                      <option value="video_mp4">Flux / Replay vidéo MP4</option>
                      <option value="audio_stream">Flux audio continu HTTPS</option>
                    </select>
                    <span className="px-3 py-2.5 rounded-xl bg-black/40 border-2 border-[#2F2358] text-xs font-black text-[#1DB954] flex items-center justify-center">
                      État : {SHOW_STATUS_LABELS[activeShow.status]}
                    </span>
                  </div>
                  <input
                    value={activeShow.streamUrl || ''}
                    onChange={(e) =>
                      persistShow({ ...activeShow, streamUrl: e.target.value.slice(0, 500) })
                    }
                    placeholder="URL réelle du flux HTTPS (https://...)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                  />
                  <input
                    value={activeShow.replayUrl || ''}
                    onChange={(e) =>
                      persistShow({ ...activeShow, replayUrl: e.target.value.slice(0, 500) })
                    }
                    placeholder="URL de rediffusion HTTPS (droits replay obligatoires)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                  />

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={runPreviewAudit}
                      className="btn-violet !min-h-[42px] !px-4 !text-xs"
                    >
                      <Eye className="w-4 h-4" /> Vérifier (Prévisualisation privée)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChangeShowStatus('LIVE')}
                      className="btn-spotify !min-h-[42px] !px-4 !text-xs"
                    >
                      <Radio className="w-4 h-4" /> Démarrer LIVE
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChangeShowStatus('INTERRUPTED')}
                      className="btn-studio !min-h-[42px] !px-4 !text-xs"
                    >
                      Interrompre
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChangeShowStatus('ENDED')}
                      className="btn-studio !min-h-[42px] !px-4 !text-xs"
                    >
                      Arrêter
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChangeShowStatus('REPLAY_AVAILABLE')}
                      className="btn-studio !min-h-[42px] !px-4 !text-xs"
                    >
                      Activer Replay
                    </button>
                  </div>

                  {activeShow.previewCheckedAt && (
                    <div className="rounded-xl bg-black/40 border border-[#2C2050] p-3.5 space-y-1.5">
                      <p className="text-[11px] font-black text-white">
                        Résultat de prévisualisation privée ({new Date(activeShow.previewCheckedAt).toLocaleTimeString('fr-FR')})
                      </p>
                      {activeShow.previewIssues.length === 0 ? (
                        <p className="text-xs text-[#86efac] flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Tous les contrôles techniques et droits sont prêts.
                        </p>
                      ) : (
                        <ul className="space-y-1 text-xs text-rose-200 list-disc pl-4">
                          {activeShow.previewIssues.map((iss, i) => (
                            <li key={i}>{iss}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* AI Agents Collaboration & Founder Override (§9) */}
                <div className="sonora-panel-framed p-5 space-y-4">
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Bot className="w-5 h-5 text-[#1DB954]" />
                    Agents IA autorisés & Contrôle prioritaire fondateur
                  </h3>
                  <div className="space-y-2">
                    {activeShow.authorizedAiAgents.length === 0 ? (
                      <p className="text-xs text-purple-200/60">Aucun agent IA assigné à cette émission.</p>
                    ) : (
                      activeShow.authorizedAiAgents.map((agName) => {
                        const interrupted = activeShow.interruptedAiAgents.includes(agName);
                        const muted = activeShow.mutedAiAgents.includes(agName);
                        return (
                          <div
                            key={agName}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/35 border border-[#2C2050] px-3 py-2.5"
                          >
                            <span className="text-xs font-black text-white">{agName}</span>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleAgentControl(agName, 'mutedAiAgents')}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer flex items-center gap-1 ${
                                  muted
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                    : 'bg-white/5 border-white/15 text-purple-100'
                                }`}
                              >
                                <MicOff className="w-3 h-3" /> {muted ? 'Voix coupée' : 'Couper voix'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleAgentControl(agName, 'interruptedAiAgents')}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer flex items-center gap-1 ${
                                  interrupted
                                    ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                                    : 'bg-white/5 border-white/15 text-purple-100'
                                }`}
                              >
                                <ShieldAlert className="w-3 h-3" /> {interrupted ? 'Suspendu' : 'Interrompre'}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleAiAssist('propose_sequences')}
                      className="btn-studio !min-h-[38px] !px-3.5 !text-[11px]"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#1DB954]" /> Proposer séquences
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleAiAssist('prepare_announcement')}
                      className="btn-studio !min-h-[38px] !px-3.5 !text-[11px]"
                    >
                      Rédiger annonce
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleAiAssist('audit_missing')}
                      className="btn-studio !min-h-[38px] !px-3.5 !text-[11px]"
                    >
                      Auditer manques
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleAiAssist('post_show_report')}
                      className="btn-studio !min-h-[38px] !px-3.5 !text-[11px]"
                    >
                      Rapport post-émission
                    </button>
                  </div>

                  {aiBusy && (
                    <p className="text-xs text-purple-200 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#1DB954]" /> Analyse IA en cours…
                    </p>
                  )}
                  {aiError && (
                    <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/40 rounded-xl p-3">
                      {aiError}
                    </p>
                  )}
                  {aiReply && (
                    <div className="rounded-xl bg-black/45 border border-[#2F2358] p-3.5 text-xs text-purple-100 whitespace-pre-wrap max-h-52 overflow-y-auto">
                      {aiReply}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. CHAT & MODERATION */}
          {subTab === 'chat' && (
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
              <div className="sonora-panel-framed p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#1DB954]" />
                    Modération du Chat Public
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await persistShow({ ...activeShow, chatEnabled: !activeShow.chatEnabled });
                        await onLogModeration(
                          activeShow.id,
                          'CHAT_TOGGLE',
                          activeShow.id,
                          `Chat ${!activeShow.chatEnabled ? 'activé' : 'désactivé'}.`
                        );
                      }}
                      className="btn-studio !min-h-[36px] !px-3.5 !text-[11px]"
                    >
                      {activeShow.chatEnabled ? 'Désactiver chat' : 'Activer chat'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await persistShow({
                          ...activeShow,
                          chatSuspended: !activeShow.chatSuspended,
                        });
                        await onLogModeration(
                          activeShow.id,
                          'CHAT_SUSPEND',
                          activeShow.id,
                          `Chat ${!activeShow.chatSuspended ? 'suspendu temporairement' : 'repris'}.`
                        );
                      }}
                      className="btn-studio !min-h-[36px] !px-3.5 !text-[11px]"
                    >
                      {activeShow.chatSuspended ? 'Reprendre' : 'Suspendre'}
                    </button>
                  </div>
                </div>

                {/* Official Announcement */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!officialMsg.trim()) return;
                    await onPostOfficialChat(activeShow.id, officialMsg.trim());
                    setOfficialMsg('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={officialMsg}
                    onChange={(e) => setOfficialMsg(e.target.value)}
                    placeholder="Publier une annonce officielle dans le chat..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                  />
                  <button type="submit" className="btn-spotify !min-h-[42px] !px-4 !text-xs">
                    <Send className="w-3.5 h-3.5" /> Annoncer
                  </button>
                </form>

                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {activeShowMessages.length === 0 ? (
                    <p className="text-xs text-purple-200/60">Aucun message pour cette émission.</p>
                  ) : (
                    activeShowMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-xl border p-3 flex flex-wrap items-start justify-between gap-2 ${
                          msg.hidden
                            ? 'bg-zinc-900/60 border-zinc-700 opacity-60'
                            : msg.isOfficial
                              ? 'bg-[#1DB954]/15 border-[#1DB954]/50'
                              : 'bg-black/35 border-[#2C2050]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-white">
                            {msg.isOfficial ? '★ OFFICIEL · ' : ''}
                            {msg.senderName}
                          </p>
                          <p className="text-xs text-purple-100/85 mt-0.5">{msg.body}</p>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleHideChat(msg)}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-purple-100 cursor-pointer"
                            title={msg.hidden ? 'Réafficher' : 'Masquer'}
                          >
                            {msg.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          {!msg.isOfficial && (
                            <button
                              type="button"
                              onClick={() => onBlockChatUser(activeShow, msg.senderUid, msg.senderName)}
                              className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 cursor-pointer"
                              title="Bloquer du chat"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Moderation History */}
              <aside className="sonora-panel-framed p-5 space-y-3 h-fit">
                <h3 className="text-sm font-black text-white">Historique de modération</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {activeShowLogs.length === 0 ? (
                    <p className="text-xs text-purple-200/55">Aucune action enregistrée.</p>
                  ) : (
                    activeShowLogs.map((l) => (
                      <div key={l.id} className="rounded-xl bg-black/35 border border-[#2C2050] p-2.5 text-[11px] space-y-0.5">
                        <p className="font-black text-[#1DB954]">{l.action}</p>
                        <p className="text-purple-100/80">{l.summary}</p>
                        <p className="text-purple-200/45">{l.actorEmail}</p>
                      </div>
                    ))
                  )}
                </div>
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  );
};
