import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCheck, Lock, MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { AdminMessage } from '../types';

interface MessagesViewProps {
  isAuthenticated: boolean;
  messages: AdminMessage[];
  currentUid?: string;
  onSendMessage: (body: string) => Promise<void>;
  onRequireAuth: () => void;
}

function getMsgMs(createdAt: unknown): number {
  if (typeof createdAt === 'object' && createdAt && 'toMillis' in createdAt) {
    return (createdAt as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function formatWaTime(createdAt: unknown): string {
  const ms = getMsgMs(createdAt);
  if (!ms) return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  isAuthenticated,
  messages,
  currentUid,
  onSendMessage,
  onRequireAuth,
}) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const thread = useMemo(() => {
    if (!currentUid) return [];
    return messages
      .filter((m) => m.userId === currentUid)
      .sort((a, b) => getMsgMs(a.createdAt) - getMsgMs(b.createdAt));
  }, [messages, currentUid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread.length]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-[#00a884]/15 border border-[#00a884]/30 flex items-center justify-center mx-auto">
          <MessageSquare className="w-7 h-7 text-[#00a884]" />
        </div>
        <h1 className="text-2xl font-bold text-white">Messagerie directe Sonora</h1>
        <p className="text-sm text-zinc-400">
          Connectez-vous pour discuter en direct avec l’équipe Sonora (support, vérification artiste, partenariats ou suivi de commande).
        </p>
        <button onClick={onRequireAuth} className="btn-spotify px-6 py-2.5 text-sm">
          Se connecter
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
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

  return (
    <div className="max-w-4xl mx-auto pb-8 h-[calc(100vh-170px)] min-h-[460px] flex flex-col">
      <div className="flex-1 flex flex-col rounded-2xl overflow-hidden border border-[#222d34] shadow-2xl bg-[#0b141a]">
        {/* WhatsApp Top Contact Bar */}
        <div className="h-16 px-4 bg-[#202c33] border-b border-[#2a3942] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#00a884] text-[#0b141a] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#e9edef] truncate flex items-center gap-1.5">
                Équipe Sonora Officiel
              </p>
              <p className="text-[11px] text-[#00a884] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00a884]" />
                En ligne · Réponse rapide
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[#8696a0]">
            <Lock className="w-3 h-3" /> Canal privé vérifié
          </span>
        </div>

        {/* WhatsApp Chat Wallpaper & Bubbles */}
        <div className="flex-1 overflow-y-auto sonora-scroll wa-chat-bg px-4 md:px-8 py-5 space-y-2.5">
          <div className="flex justify-center mb-3">
            <span className="px-3 py-1 rounded-lg bg-[#182229]/90 text-[11px] text-[#8696a0] border border-[#222d34]">
              Aujourd’hui · Support direct Sonora
            </span>
          </div>

          {thread.length === 0 ? (
            <div className="flex justify-center pt-10">
              <div className="max-w-sm rounded-xl bg-[#182229] border border-[#2a3942] px-4 py-3 text-center text-xs text-[#aebac1] leading-relaxed">
                Envoyez votre premier message à l’administration Sonora. Vos échanges restent strictement privés.
              </div>
            </div>
          ) : (
            thread.map((msg) => {
              const isMine = msg.senderRole !== 'admin';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`relative max-w-[82%] sm:max-w-[70%] px-3 py-2 text-[13.5px] leading-snug shadow-sm ${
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
                    <div className="flex items-center justify-end gap-1 -mt-1 text-[10px] text-[#8696a0] select-none">
                      <span>{formatWaTime(msg.createdAt)}</span>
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

        {/* WhatsApp Bottom Composer Bar */}
        <form
          onSubmit={handleSubmit}
          className="px-3 py-2.5 bg-[#202c33] border-t border-[#2a3942] flex items-center gap-2.5 shrink-0"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1200}
            placeholder="Taper un message"
            className="flex-1 px-4 py-2.5 rounded-lg bg-[#2a3942] text-sm text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Envoyer le message"
            className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#06cf9c] text-[#0b141a] flex items-center justify-center cursor-pointer disabled:opacity-40 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
