import React, { useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';
import {
  AiCatalogAgent,
  AiChatMessage,
  AiChatThread,
  WebCitationSource,
  WebImageResult,
} from '../types';

interface AdminAiAgentChatPanelProps {
  agents: AiCatalogAgent[];
  threads: AiChatThread[];
  actorEmail: string;
  platformContext: Record<string, unknown>;
  onSaveThread: (thread: Omit<AiChatThread, 'updatedAt'>) => Promise<void>;
  onDeleteThread: (threadId: string) => Promise<void>;
  onApplyDirectiveToAgent: (agent: AiCatalogAgent, newDirective: string) => Promise<void>;
}

const QUICK_PROMPTS = [
  'Analyse notre configuration actuelle et propose 3 actions prioritaires concrètes.',
  'Montre-moi des images de concert Afrobeats sur scène pour inspirer notre bannière.',
  'Comment adapter nos offres et campagnes au nouveau nom de devise sans perturber les artistes ?',
  'Propose-moi une nouvelle directive plus exigeante pour que tu vérifies les droits sponsors.',
];

function renderFormattedLines(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={idx} className="h-2" />;
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h4 key={idx} className="text-sm font-black text-[#1DB954] mt-2 mb-1">
          {trimmed.slice(4).replace(/\*\*/g, '')}
        </h4>
      );
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h3 key={idx} className="text-[15px] font-black text-white mt-2.5 mb-1">
          {trimmed.slice(3).replace(/\*\*/g, '')}
        </h3>
      );
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('• ') || trimmed.startsWith('* ')) {
      return (
        <div key={idx} className="flex items-start gap-2 pl-1">
          <span className="text-[#1DB954] font-black mt-0.5">•</span>
          <span className="flex-1">{trimmed.slice(2).replace(/\*\*/g, '')}</span>
        </div>
      );
    }
    return (
      <p key={idx} className="leading-relaxed">
        {line.replace(/\*\*/g, '')}
      </p>
    );
  });
}

export const AdminAiAgentChatPanel: React.FC<AdminAiAgentChatPanelProps> = ({
  agents,
  threads,
  actorEmail,
  platformContext,
  onSaveThread,
  onDeleteThread,
  onApplyDirectiveToAgent,
}) => {
  const [selectedAgentId, setSelectedAgentId] = useState<string>('council');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [applyingDirId, setApplyingDirId] = useState<string | null>(null);
  const [appliedDirIds, setAppliedDirIds] = useState<Record<string, boolean>>({});
  const [forceWebImages, setForceWebImages] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || null,
    [threads, activeThreadId]
  );

  const effectiveMode: 'single' | 'council' = activeThread
    ? activeThread.mode
    : selectedAgentId === 'council'
      ? 'council'
      : 'single';

  const activeAgent = useMemo(() => {
    const id = activeThread?.agentId || (selectedAgentId !== 'council' ? selectedAgentId : '');
    return agents.find((a) => a.id === id) || null;
  }, [activeThread, selectedAgentId, agents]);

  const scrollToBottom = () => {
    window.setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 60);
  };

  const handleNewConversation = (targetId: string) => {
    setSelectedAgentId(targetId);
    setActiveThreadId(null);
    setError('');
  };

  const handleCopy = async (msgId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(msgId);
      window.setTimeout(() => setCopiedId((p) => (p === msgId ? null : p)), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;
    setError('');
    setInput('');
    setSending(true);

    const nowIso = new Date().toISOString();
    const userMsg: AiChatMessage = {
      id: `m_${Date.now()}_u`,
      role: 'user',
      content: text,
      createdAt: nowIso,
    };

    const existingMsgs = activeThread?.messages || [];
    const nextMsgs = [...existingMsgs, userMsg].slice(-60);
    const threadId = activeThread?.id || `chat_${Date.now()}`;
    const agentName =
      effectiveMode === 'council'
        ? 'Conseil Multi-Agents Sonora'
        : activeAgent?.name || 'Agent IA Sonora';
    const threadTitle =
      activeThread?.title || (text.length > 52 ? `${text.slice(0, 52)}…` : text);

    scrollToBottom();

    try {
      const resp = await fetch('/api/ai/agent-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: effectiveMode,
          agent: activeAgent
            ? {
                id: activeAgent.id,
                name: activeAgent.name,
                roleTitle: activeAgent.roleTitle,
                domain: activeAgent.domain,
                watchedDomains: activeAgent.watchedDomains,
                priority: activeAgent.priority,
                mode: activeAgent.mode,
                directive: activeAgent.directive,
              }
            : null,
          agents: agents
            .filter((a) => a.enabled)
            .map((a) => ({
              id: a.id,
              name: a.name,
              roleTitle: a.roleTitle,
              domain: a.domain,
              priority: a.priority,
              mode: a.mode,
              directive: a.directive,
            })),
          messages: nextMsgs.map((m) => ({ role: m.role, content: m.content })),
          platformContext,
          searchImages: forceWebImages,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        reply?: string;
        suggestedDirective?: string;
        images?: WebImageResult[];
        sources?: WebCitationSource[];
        error?: string;
      };

      if (!resp.ok || !data.reply) {
        throw new Error(data.error || `Erreur serveur (${resp.status}).`);
      }

      const safeImages = Array.isArray(data.images) ? data.images.slice(0, 6) : [];
      const safeSources = Array.isArray(data.sources) ? data.sources.slice(0, 6) : [];

      const botMsg: AiChatMessage = {
        id: `m_${Date.now()}_a`,
        role: 'assistant',
        content: data.reply,
        agentName,
        ...(data.suggestedDirective ? { suggestedDirective: data.suggestedDirective } : {}),
        ...(safeImages.length > 0 ? { images: safeImages } : {}),
        ...(safeSources.length > 0 ? { sources: safeSources } : {}),
        createdAt: new Date().toISOString(),
      };

      const savedThread: Omit<AiChatThread, 'updatedAt'> = {
        id: threadId,
        title: threadTitle,
        mode: effectiveMode,
        ...(effectiveMode === 'single' && activeAgent?.id ? { agentId: activeAgent.id } : {}),
        agentName,
        ownerEmail: actorEmail,
        messages: [...nextMsgs, botMsg].slice(-80),
      };

      await onSaveThread(savedThread);
      setActiveThreadId(threadId);
      scrollToBottom();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de communication avec l’agent IA.');
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  const handleApplyDirective = async (msg: AiChatMessage) => {
    if (!activeAgent || !msg.suggestedDirective) return;
    setApplyingDirId(msg.id);
    try {
      await onApplyDirectiveToAgent(activeAgent, msg.suggestedDirective);
      setAppliedDirIds((prev) => ({ ...prev, [msg.id]: true }));
    } finally {
      setApplyingDirId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5">
      {/* Left sidebar: Choose Agent + Saved Conversations */}
      <aside className="sonora-panel-framed p-4 flex flex-col gap-4 max-h-[680px]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1DB954]" />
            Interlocuteurs IA
          </h3>
          <button
            type="button"
            onClick={() => handleNewConversation(selectedAgentId)}
            className="btn-spotify !min-h-[34px] !px-3 !py-1 !text-[11px]"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Nouveau
          </button>
        </div>

        <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => handleNewConversation('council')}
            className={`w-full text-left px-3 py-2.5 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-2.5 ${
              effectiveMode === 'council' && !activeThread
                ? 'bg-[#1DB954]/20 border-[#1DB954] text-white'
                : 'bg-black/35 border-[#2C2050] text-purple-100 hover:border-[#8B2DF5]'
            }`}
          >
            <Users className="w-4 h-4 text-[#1DB954] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-black truncate">Conseil Multi-Agents</p>
              <p className="text-[10px] text-purple-200/65 truncate">
                {agents.filter((a) => a.enabled).length} agents actifs coordonnés
              </p>
            </div>
          </button>

          {agents.map((ag) => {
            const isSel = !activeThread && selectedAgentId === ag.id;
            return (
              <button
                key={ag.id}
                type="button"
                onClick={() => handleNewConversation(ag.id)}
                className={`w-full text-left px-3 py-2 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-2.5 ${
                  isSel
                    ? 'bg-[#8B2DF5]/25 border-[#A855F7] text-white'
                    : 'bg-black/30 border-[#2C2050] text-purple-100/85 hover:border-[#8B2DF5]'
                }`}
              >
                <Bot className="w-4 h-4 shrink-0 text-[#A855F7]" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold truncate">{ag.name}</p>
                  <p className="text-[10px] text-purple-200/60 truncate">
                    {ag.enabled ? 'Actif' : 'En pause'} · v{ag.version}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="border-t border-[#2C2050] pt-3 flex-1 min-h-0 flex flex-col gap-2">
          <p className="text-[11px] font-black uppercase tracking-wider text-purple-200/60">
            Historique ({threads.length})
          </p>
          <div className="space-y-1.5 overflow-y-auto pr-1 flex-1">
            {threads.length === 0 ? (
              <p className="text-[11px] text-purple-200/50">
                Vos discussions enregistrées apparaîtront ici.
              </p>
            ) : (
              threads.map((th) => {
                const isActive = activeThreadId === th.id;
                return (
                  <div
                    key={th.id}
                    className={`group flex items-center gap-1.5 rounded-xl border px-2.5 py-2 transition-all ${
                      isActive
                        ? 'bg-white/10 border-[#1DB954]/70 text-white'
                        : 'bg-black/25 border-[#2C2050] text-purple-100/80 hover:border-purple-400/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveThreadId(th.id);
                        setError('');
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-xs font-bold truncate">{th.title}</p>
                      <p className="text-[10px] text-purple-200/55 truncate">
                        {th.agentName} · {th.messages.length} msg
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeThreadId === th.id) setActiveThreadId(null);
                        onDeleteThread(th.id);
                      }}
                      title="Supprimer cette discussion"
                      className="p-1 rounded-lg text-rose-300/70 hover:text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </aside>

      {/* Right Chat Workspace (ChatGPT / Claude / Gemini feel) */}
      <section className="sonora-panel-framed flex flex-col h-[680px] overflow-hidden">
        {/* Top bar */}
        <header className="px-5 py-4 border-b border-[#2C2050] bg-black/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1DB954] to-[#8B2DF5] flex items-center justify-center shrink-0">
              {effectiveMode === 'council' ? (
                <Users className="w-5 h-5 text-black" />
              ) : (
                <Bot className="w-5 h-5 text-black" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white truncate">
                {effectiveMode === 'council'
                  ? 'Conseil Multi-Agents Sonora'
                  : activeAgent?.name || 'Sélectionnez un agent'}
              </p>
              <p className="text-[11px] text-purple-200/70 truncate">
                {effectiveMode === 'council'
                  ? 'Dialogue coordonné — adapté à vos consignes et données réelles'
                  : activeAgent?.roleTitle || 'Assistant IA adaptatif'}
              </p>
            </div>
          </div>
          {activeAgent && effectiveMode === 'single' && (
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#1DB954]/15 border border-[#1DB954]/40 text-[#86efac]">
              Directive v{activeAgent.version} active
            </span>
          )}
        </header>

        {/* Message stream */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {!activeThread || activeThread.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1DB954]/20 to-[#8B2DF5]/30 border-2 border-[#3B266D] flex items-center justify-center">
                <Sparkles className="w-7 h-7 text-[#1DB954]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xl font-black text-white">
                  Échangez directement avec vos agents IA
                </h3>
                <p className="text-sm text-purple-200/70">
                  Posez vos questions, affinez vos règles ou donnez de nouvelles instructions : vos
                  agents répondent en direct sur la base réelle de Sonora et s’adaptent à votre
                  style.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => handleSend(qp)}
                    className="text-left p-3.5 rounded-2xl bg-black/40 border-2 border-[#2C2050] hover:border-[#1DB954] text-xs font-semibold text-purple-100 transition-all cursor-pointer"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeThread.messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3.5 text-sm space-y-2 border-2 ${
                      isUser
                        ? 'bg-[#1DB954]/20 border-[#1DB954]/50 text-white'
                        : 'bg-[#140E27] border-[#2F2358] text-purple-50'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center justify-between gap-3 pb-1 border-b border-white/10">
                        <span className="text-[11px] font-black text-[#1DB954] flex items-center gap-1.5">
                          <Sparkles className="w-3 h-3" />
                          {msg.agentName || 'Agent IA'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-200/70 hover:text-white cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#1DB954]" /> Copié
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copier
                            </>
                          )}
                        </button>
                      </div>
                    )}
                    <div className="space-y-1">{renderFormattedLines(msg.content)}</div>

                    {!isUser && Array.isArray(msg.images) && msg.images.length > 0 && (
                      <div className="pt-3 border-t border-white/10 space-y-2">
                        <p className="text-[11px] font-black text-[#1DB954] flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5" />
                          Images trouvées sur Internet ({msg.images.length})
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {msg.images.map((img) => (
                            <div
                              key={img.id}
                              className="rounded-xl overflow-hidden border border-[#2F2358] bg-black/50 flex flex-col"
                            >
                              <a
                                href={img.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="block aspect-[4/3] bg-zinc-950 overflow-hidden"
                              >
                                <img
                                  src={img.thumbUrl || img.imageUrl}
                                  alt={img.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover hover:scale-105 transition-transform"
                                />
                              </a>
                              <div className="p-2 space-y-1">
                                <p className="text-[10px] font-bold text-white truncate" title={img.title}>
                                  {img.title}
                                </p>
                                <div className="flex items-center justify-between gap-1 text-[9px] text-purple-200/70">
                                  <span className="truncate">{img.sourceName} · {img.license}</span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleCopy(`${img.id}_url`, img.imageUrl)}
                                      title="Copier le lien de l’image"
                                      className="p-1 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                                    >
                                      {copiedId === `${img.id}_url` ? (
                                        <Check className="w-2.5 h-2.5 text-[#1DB954]" />
                                      ) : (
                                        <Copy className="w-2.5 h-2.5" />
                                      )}
                                    </button>
                                    <a
                                      href={img.sourceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Ouvrir la source"
                                      className="p-1 rounded bg-white/10 hover:bg-white/20 text-white"
                                    >
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {!isUser && Array.isArray(msg.sources) && msg.sources.length > 0 && (
                      <div className="pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
                        {msg.sources.map((src, idx) => (
                          <a
                            key={`${src.url}_${idx}`}
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-purple-100"
                          >
                            <ExternalLink className="w-2.5 h-2.5" />
                            <span className="max-w-[160px] truncate">{src.title || src.url}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {!isUser && msg.suggestedDirective && activeAgent && effectiveMode === 'single' && (
                      <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] text-amber-200/90 flex-1 min-w-[180px]">
                          <strong>Nouvelle directive détectée :</strong> {msg.suggestedDirective}
                        </p>
                        <button
                          type="button"
                          disabled={applyingDirId === msg.id || appliedDirIds[msg.id]}
                          onClick={() => handleApplyDirective(msg)}
                          className="btn-spotify !min-h-[34px] !px-3.5 !py-1.5 !text-[11px]"
                        >
                          {appliedDirIds[msg.id] ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Directive appliquée
                            </>
                          ) : applyingDirId === msg.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Application…
                            </>
                          ) : (
                            <>
                              <Wand2 className="w-3.5 h-3.5" /> Adapter l’agent
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#140E27] border-2 border-[#2F2358] text-xs font-bold text-purple-100">
                <Loader2 className="w-4 h-4 animate-spin text-[#1DB954]" />
                Réflexion en cours avec les données réelles de Sonora…
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-2 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/50 text-xs font-bold text-rose-200">
            {error}
          </div>
        )}

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-[#2C2050] bg-black/40 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setForceWebImages((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                forceWebImages
                  ? 'bg-[#1DB954]/20 border-[#1DB954] text-[#86efac]'
                  : 'bg-black/40 border-[#2F2358] text-purple-200/75 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              {forceWebImages ? 'Recherche d’images Web : ACTIVÉE' : 'Forcer recherche d’images Web'}
            </button>
            <span className="text-[10px] text-purple-200/55">
              Demandez « montre-moi des images de… » pour afficher des photos réelles d’Internet.
            </span>
          </div>
          <div className="flex items-end gap-3">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={
                effectiveMode === 'council'
                  ? 'Écrivez au Conseil Multi-Agents Sonora… (Entrée pour envoyer)'
                  : `Discutez avec ${activeAgent?.name || 'votre agent IA'}… (Entrée pour envoyer)`
              }
              className="flex-1 resize-none px-4 py-3 rounded-2xl bg-[#0D081C] border-2 border-[#2F2358] focus:border-[#1DB954] outline-none text-sm text-white placeholder:text-purple-200/40"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="btn-spotify !min-h-[54px] !px-6 shrink-0 disabled:opacity-50"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Envoyer
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
