import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  CalendarPlus,
  CheckCircle2,
  Cpu,
  Mic,
  MicOff,
  Play,
  Plus,
  Save,
  Send,
  Shield,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  AgentOrderRecord,
  SecretVoiceAgentConfig,
  SupremeActionPayload,
  SupremeAiActionType,
  SupremeEventPlan,
  SupremeFeatureRequest,
  SupremeFeatureStatus,
} from '../types';

type SupremeSubTab = 'catalog' | 'events' | 'secret_agent';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

interface SupremeApiResponse {
  ok?: boolean;
  reply: string;
  voiceReply: string;
  featureTitle: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  executionPlan: string[];
  actionType: SupremeAiActionType;
  actionSummary?: string;
  actionPayload?: SupremeActionPayload;
  eventPlan?: SupremeEventPlan;
  error?: string;
}

interface AdminSupremeAiPanelProps {
  actorEmail: string;
  platformContext: {
    currencyName: string;
    currencySymbol: string;
    tracksCount: number;
    usersCount: number;
    plansCount: number;
    festivalsCount: number;
    pendingPayments: number;
  };
  featureRequests: SupremeFeatureRequest[];
  voiceAgentConfig: SecretVoiceAgentConfig | null;
  agentOrders: AgentOrderRecord[];
  onSaveFeatureRequest: (
    item: Omit<SupremeFeatureRequest, 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateFeatureStatus: (
    item: SupremeFeatureRequest,
    status: SupremeFeatureStatus,
    executionResult?: string
  ) => Promise<void>;
  onDeleteFeatureRequest: (id: string) => Promise<void>;
  onSaveVoiceAgentConfig: (
    cfg: Omit<SecretVoiceAgentConfig, 'updatedAt'>
  ) => Promise<void>;
  onSaveAgentOrder: (order: Omit<AgentOrderRecord, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onExecuteSupremeAction: (payload: {
    actionType: SupremeAiActionType;
    actionSummary?: string;
    actionPayload?: SupremeActionPayload;
    eventPlan?: SupremeEventPlan;
    sourceLabel: string;
  }) => Promise<string>;
}

const DEFAULT_SECRET_CONFIG: Omit<SecretVoiceAgentConfig, 'updatedAt'> = {
  id: 'default',
  name: 'Zola',
  codename: 'SENTINELLE-01',
  role: 'Agent Exécutif Secret de l’administration Sonora',
  voice: 'Kore',
  voiceStyle: 'Voix française calme, précise, confiante et réactive',
  instructions:
    'Tu exécutes avec rigueur chaque ordre du fondateur sur Sonora. Réponds de façon concise, claire et orientée action.',
  updatedByEmail: '',
};

const ACTION_LABELS: Record<SupremeAiActionType, string> = {
  none: 'Spécification privée',
  create_event: 'Créer événement / festival',
  create_announcement: 'Publier annonce officielle',
  update_currency: 'Changer devise monétaire',
  create_ai_agent: 'Créer un agent IA',
  create_catalog: 'Créer catalogue musical',
  send_global_notification: 'Notification globale',
  toggle_autopilot: 'Basculer pilote automatique',
};

const PRIORITY_STYLE: Record<string, string> = {
  low: 'bg-zinc-700/60 text-zinc-200 border-zinc-600',
  medium: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  high: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  critical: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
};

const STATUS_STYLE: Record<SupremeFeatureStatus, string> = {
  PROPOSED: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
  IN_PROGRESS: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  EXECUTED: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  ARCHIVED: 'bg-zinc-700/60 text-zinc-300 border-zinc-600',
};

const QUICK_SUPREME_PROMPTS = [
  'Change la devise monétaire globale en ECO (symbole ECO)',
  'Publie une annonce officielle pour les nouveaux concours de la semaine',
  'Crée un agent IA nommé Sentinel-Top pour renouveler les classements chaque matin',
  'Ajoute dans le catalogue privé un système de billetterie QR pour les concerts live',
];

const QUICK_VOICE_ORDERS = [
  'Zola, crée un événement Festival Afrobeats à Abidjan le 20 août avec 500 000 FCFA de prix.',
  'Zola, publie une annonce officielle pour féliciter les artistes du Top 5.',
  'Zola, active le pilote automatique des agents sur la plateforme.',
  'Zola, change le nom de la devise en Nouveau ECO.',
];

export const AdminSupremeAiPanel: React.FC<AdminSupremeAiPanelProps> = ({
  actorEmail,
  platformContext,
  featureRequests,
  voiceAgentConfig,
  agentOrders,
  onSaveFeatureRequest,
  onUpdateFeatureStatus,
  onDeleteFeatureRequest,
  onSaveVoiceAgentConfig,
  onSaveAgentOrder,
  onExecuteSupremeAction,
}) => {
  const [subTab, setSubTab] = useState<SupremeSubTab>('secret_agent');
  const [promptInput, setPromptInput] = useState('');
  const [eventPrompt, setEventPrompt] = useState('');
  const [agentPrompt, setAgentPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [autoExecuteOrders, setAutoExecuteOrders] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [lastEventDraft, setLastEventDraft] = useState<SupremeApiResponse | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupremeFeatureStatus>('ALL');

  const [personaDraft, setPersonaDraft] = useState<Omit<SecretVoiceAgentConfig, 'updatedAt'>>({
    ...DEFAULT_SECRET_CONFIG,
    updatedByEmail: actorEmail,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (voiceAgentConfig) {
      setPersonaDraft({
        id: voiceAgentConfig.id || 'default',
        name: voiceAgentConfig.name || 'Zola',
        codename: voiceAgentConfig.codename || 'SENTINELLE-01',
        role: voiceAgentConfig.role || DEFAULT_SECRET_CONFIG.role,
        voice: voiceAgentConfig.voice || 'Kore',
        voiceStyle: voiceAgentConfig.voiceStyle || DEFAULT_SECRET_CONFIG.voiceStyle,
        instructions: voiceAgentConfig.instructions || DEFAULT_SECRET_CONFIG.instructions,
        updatedByEmail: actorEmail,
      });
    }
  }, [voiceAgentConfig, actorEmail]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakText = async (text: string) => {
    const clean = text.trim().slice(0, 700);
    if (!clean) return;
    stopSpeaking();
    setIsSpeaking(true);

    try {
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clean,
          voice: personaDraft.voice,
          style: personaDraft.voiceStyle,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          audioRef.current = audio;
          audio.onended = () => setIsSpeaking(false);
          audio.onerror = () => setIsSpeaking(false);
          await audio.play();
          return;
        }
      }
    } catch {
      // Fall back to browser SpeechSynthesis below
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = 'fr-FR';
      const voices = window.speechSynthesis.getVoices();
      const fr = voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
      if (fr) utter.voice = fr;
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    } else {
      setIsSpeaking(false);
    }
  };

  const toggleMicrophone = (target: 'events' | 'secret_agent' | 'catalog') => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      setErrorMsg('La dictée vocale n’est pas supportée par ce navigateur. Utilisez Chrome ou Edge, ou écrivez votre ordre.');
      return;
    }
    setErrorMsg('');
    const rec = new Rec();
    rec.lang = 'fr-FR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        if (target === 'events') setEventPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        else if (target === 'catalog') setPromptInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        else setAgentPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setStatusMsg(`Capté au micro : « ${transcript.trim()} »`);
      }
    };
    rec.onerror = () => {
      setIsListening(false);
      setErrorMsg('Autorisez l’accès au micro pour parler à votre agent.');
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  const callSupremeApi = async (
    mode: 'feature_catalog' | 'event_planner' | 'secret_agent',
    prompt: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }> = []
  ): Promise<SupremeApiResponse> => {
    const resp = await fetch('/api/ai/supreme-command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        prompt,
        history,
        agentPersona: personaDraft,
        platformContext,
      }),
    });
    const data = (await resp.json()) as SupremeApiResponse;
    if (!resp.ok || data.error) {
      throw new Error(data.error || 'Erreur lors de l’appel à l’IA Suprême.');
    }
    return data;
  };

  const handleSubmitCatalogRequest = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? promptInput).trim();
    if (!text) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const data = await callSupremeApi('feature_catalog', text);
      const id = `sup_${Date.now()}`;
      await onSaveFeatureRequest({
        id,
        title: (data.featureTitle || text.slice(0, 80)).slice(0, 160),
        category: (data.category || 'Plateforme').slice(0, 80),
        priority: data.priority || 'medium',
        status: 'PROPOSED',
        prompt: text.slice(0, 2000),
        aiReply: data.reply.slice(0, 4000),
        executionPlan: (data.executionPlan || []).slice(0, 12).map((s) => String(s).slice(0, 240)),
        actionType: data.actionType || 'none',
        actionSummary: data.actionSummary?.slice(0, 300),
        actionPayload: data.actionPayload,
        eventPlan: data.eventPlan,
        createdByEmail: actorEmail,
      });
      setPromptInput('');
      setStatusMsg(`Fiche « ${data.featureTitle} » ajoutée au catalogue privé.`);
      if (autoSpeak && data.voiceReply) {
        void speakText(data.voiceReply);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur IA Suprême.');
    } finally {
      setBusy(false);
    }
  };

  const handleExecuteCatalogItem = async (item: SupremeFeatureRequest) => {
    if (item.actionType === 'none') {
      await onUpdateFeatureStatus(item, 'IN_PROGRESS', 'Prise en charge dans le catalogue privé.');
      setStatusMsg('Fiche marquée « En cours ».');
      return;
    }
    setExecutingId(item.id);
    setErrorMsg('');
    try {
      const result = await onExecuteSupremeAction({
        actionType: item.actionType,
        actionSummary: item.actionSummary || item.title,
        actionPayload: item.actionPayload,
        eventPlan: item.eventPlan,
        sourceLabel: `IA Suprême · ${item.title}`,
      });
      await onUpdateFeatureStatus(item, 'EXECUTED', result);
      setStatusMsg(`Exécuté en temps réel : ${result}`);
      if (autoSpeak) void speakText(`Ordre exécuté : ${result}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Exécution impossible.');
    } finally {
      setExecutingId(null);
    }
  };

  const handlePlanEvent = async () => {
    const text = eventPrompt.trim();
    if (!text) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const data = await callSupremeApi('event_planner', text);
      setLastEventDraft(data);
      setStatusMsg(`Programme « ${data.eventPlan?.title || data.featureTitle} » prêt à être lancé.`);
      if (autoSpeak && data.voiceReply) {
        void speakText(data.voiceReply);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur de planification.');
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchPlannedEvent = async () => {
    if (!lastEventDraft?.eventPlan) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const result = await onExecuteSupremeAction({
        actionType: 'create_event',
        actionSummary: `Événement : ${lastEventDraft.eventPlan.title || lastEventDraft.featureTitle}`,
        eventPlan: lastEventDraft.eventPlan,
        sourceLabel: 'Organisateur IA Événements',
      });
      await onSaveFeatureRequest({
        id: `evt_${Date.now()}`,
        title: (lastEventDraft.eventPlan.title || lastEventDraft.featureTitle).slice(0, 160),
        category: 'Événement',
        priority: 'high',
        status: 'EXECUTED',
        prompt: eventPrompt.trim() || 'Événement vocal',
        aiReply: lastEventDraft.reply.slice(0, 4000),
        executionPlan: (lastEventDraft.eventPlan.checklist || lastEventDraft.executionPlan || []).slice(0, 12),
        actionType: 'create_event',
        eventPlan: lastEventDraft.eventPlan,
        executedAt: new Date().toISOString(),
        executionResult: result,
        createdByEmail: actorEmail,
      });
      setLastEventDraft(null);
      setEventPrompt('');
      setStatusMsg(`Événement lancé en temps réel : ${result}`);
      if (autoSpeak) void speakText(`C'est fait ! ${result}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de lancer l’événement.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendSecretOrder = async (channel: 'voice' | 'text', overrideText?: string) => {
    const text = (overrideText ?? agentPrompt).trim();
    if (!text) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const history = agentOrders
        .slice(0, 4)
        .reverse()
        .flatMap((o) => [
          { role: 'user' as const, content: o.commandText },
          { role: 'assistant' as const, content: o.aiReply },
        ]);
      const data = await callSupremeApi('secret_agent', text, history);
      const orderId = `ord_${Date.now()}`;
      let status: AgentOrderRecord['status'] = 'PENDING';
      let executionResult = '';

      if (autoExecuteOrders && data.actionType && data.actionType !== 'none') {
        try {
          executionResult = await onExecuteSupremeAction({
            actionType: data.actionType,
            actionSummary: data.actionSummary || data.featureTitle,
            actionPayload: data.actionPayload,
            eventPlan: data.eventPlan,
            sourceLabel: `Agent Secret ${personaDraft.name}`,
          });
          status = 'EXECUTED';
        } catch (execErr) {
          status = 'FAILED';
          executionResult = execErr instanceof Error ? execErr.message : 'Échec exécution.';
        }
      }

      await onSaveAgentOrder({
        id: orderId,
        agentName: personaDraft.name,
        channel,
        commandText: text.slice(0, 2000),
        aiReply: data.reply.slice(0, 3000),
        voiceReply: (data.voiceReply || data.reply).slice(0, 1000),
        actionType: data.actionType || 'none',
        actionSummary: data.actionSummary?.slice(0, 300),
        status,
        executionResult: executionResult?.slice(0, 500) || undefined,
        issuedByEmail: actorEmail,
      });

      // Also save actionable feature/spec to private catalog if meaningful
      if (data.actionType && data.actionType !== 'none') {
        await onSaveFeatureRequest({
          id: `sup_${Date.now()}`,
          title: (data.featureTitle || text.slice(0, 80)).slice(0, 160),
          category: (data.category || 'Ordre Agent Secret').slice(0, 80),
          priority: data.priority || 'high',
          status: status === 'EXECUTED' ? 'EXECUTED' : 'PROPOSED',
          prompt: text.slice(0, 2000),
          aiReply: data.reply.slice(0, 4000),
          executionPlan: (data.executionPlan || []).slice(0, 12),
          actionType: data.actionType,
          actionSummary: data.actionSummary?.slice(0, 300),
          actionPayload: data.actionPayload,
          eventPlan: data.eventPlan,
          executedAt: status === 'EXECUTED' ? new Date().toISOString() : undefined,
          executionResult: executionResult || undefined,
          createdByEmail: actorEmail,
        });
      }

      setAgentPrompt('');
      setStatusMsg(
        status === 'EXECUTED'
          ? `${personaDraft.name} a exécuté votre ordre : ${executionResult}`
          : `${personaDraft.name} a répondu et enregistré l’ordre.`
      );
      if (autoSpeak && (data.voiceReply || data.reply)) {
        void speakText(data.voiceReply || data.reply);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur Agent Secret.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePersona = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await onSaveVoiceAgentConfig({
        ...personaDraft,
        id: 'default',
        updatedByEmail: actorEmail,
      });
      setStatusMsg(`Identité de l’agent secret « ${personaDraft.name} » enregistrée.`);
      if (autoSpeak) {
        void speakText(`Bonjour fondateur. Je suis ${personaDraft.name}, nom de code ${personaDraft.codename}. Je suis prêt à exécuter vos ordres.`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur de sauvegarde.');
    } finally {
      setBusy(false);
    }
  };

  const filteredRequests = featureRequests.filter((r) =>
    statusFilter === 'ALL' ? true : r.status === statusFilter
  );

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-3xl border border-purple-500/40 bg-gradient-to-br from-[#231144] via-[#120d26] to-[#0b1f1a] p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-purple-300">
              <Shield className="w-3.5 h-3.5 text-[#1DB954]" />
              Espace privé · Contrôle exécutif & IA vocale
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white">
              IA Suprême, Catalogue privé & Agent Secret ({personaDraft.name})
            </h2>
            <p className="text-xs text-zinc-300 max-w-2xl">
              Dictez ou écrivez vos ordres : l’IA répond vocalement, enregistre vos spécifications dans votre catalogue privé et exécute directement les actions réelles dans Sonora.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer ${
                autoSpeak
                  ? 'bg-[#1DB954]/20 border-[#1DB954]/60 text-emerald-200'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              Voix IA : {autoSpeak ? 'Activée' : 'Coupée'}
            </button>
            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-rose-500/20 border border-rose-400/50 text-rose-200 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                Stop audio
              </button>
            )}
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'secret_agent', label: `Agent Secret Vocal (${personaDraft.name})`, icon: Mic },
              { id: 'catalog', label: `IA Suprême & Catalogue privé (${featureRequests.length})`, icon: Cpu },
              { id: 'events', label: 'Événements & Projets vocaux', icon: CalendarPlus },
            ] as { id: SupremeSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-extrabold cursor-pointer transition-all ${
                  active
                    ? 'bg-white text-black shadow-lg'
                    : 'bg-black/40 border border-white/10 text-zinc-300 hover:text-white hover:bg-black/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* SUB-TAB 1: AGENT SECRET VOCAL */}
      {subTab === 'secret_agent' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left: Voice Command Console */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-3xl bg-[#121218] border border-zinc-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-purple-300">
                    {personaDraft.codename} · Liaison vocale directe
                  </p>
                  <h3 className="text-base font-extrabold text-white mt-0.5">
                    Donnez un ordre à {personaDraft.name}
                  </h3>
                </div>
                <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoExecuteOrders}
                    onChange={(e) => setAutoExecuteOrders(e.target.checked)}
                    className="accent-[#1DB954]"
                  />
                  Exécuter automatiquement les ordres
                </label>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <button
                  type="button"
                  onClick={() => toggleMicrophone('secret_agent')}
                  className={`inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl text-sm font-black cursor-pointer transition-all shrink-0 ${
                    isListening
                      ? 'bg-rose-500 text-white animate-pulse shadow-[0_0_25px_rgba(244,63,94,0.5)]'
                      : 'bg-gradient-to-r from-[#8B2DF5] to-[#1DB954] text-black hover:brightness-110'
                  }`}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  {isListening ? 'Arrêter le micro' : 'Parler au micro'}
                </button>
                <textarea
                  rows={2}
                  value={agentPrompt}
                  onChange={(e) => setAgentPrompt(e.target.value)}
                  placeholder={`Ex. « ${personaDraft.name}, organise un événement à Abidjan… »`}
                  className="flex-1 rounded-2xl bg-black border border-zinc-700 px-3.5 py-2.5 text-sm text-white resize-none focus:outline-none focus:border-[#1DB954]"
                />
                <button
                  type="button"
                  disabled={busy || !agentPrompt.trim()}
                  onClick={() => handleSendSecretOrder(isListening ? 'voice' : 'text')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#1DB954] hover:bg-[#1ed760] text-black text-sm font-black cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                  {busy ? 'En cours…' : 'Envoyer'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {QUICK_VOICE_ORDERS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setAgentPrompt(q);
                      void handleSendSecretOrder('text', q);
                    }}
                    className="px-3 py-1.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] text-zinc-200 cursor-pointer text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Order Execution Log */}
            <div className="rounded-3xl bg-[#121218] border border-zinc-800 p-5 space-y-3">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#FFB800]" />
                Journal d’ordres exécutés ({agentOrders.length})
              </h4>
              {agentOrders.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  Aucun ordre envoyé pour l’instant. Cliquez sur « Parler au micro » ou tapez votre première instruction.
                </p>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {agentOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-2xl bg-black/50 border border-zinc-800 p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          {ord.channel === 'voice' ? <Mic className="w-3.5 h-3.5 text-purple-300" /> : <Cpu className="w-3.5 h-3.5 text-sky-300" />}
                          {ord.agentName} · {ACTION_LABELS[ord.actionType] || ord.actionType}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            ord.status === 'EXECUTED'
                              ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                              : ord.status === 'FAILED'
                                ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                                : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                          }`}
                        >
                          {ord.status === 'EXECUTED' ? 'Exécuté' : ord.status === 'FAILED' ? 'Échec' : 'En attente'}
                        </span>
                      </div>
                      <p className="text-zinc-300">
                        <strong className="text-zinc-400">Ordre :</strong> {ord.commandText}
                      </p>
                      <p className="text-emerald-100/90 leading-relaxed">
                        <strong className="text-purple-300">{ord.agentName} :</strong> {ord.aiReply}
                      </p>
                      {ord.executionResult && (
                        <p className="text-[11px] text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">
                          {ord.executionResult}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void speakText(ord.voiceReply || ord.aiReply)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[11px] text-white cursor-pointer"
                        >
                          <Play className="w-3 h-3" /> Réécouter
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Editable Secret Agent Persona */}
          <div className="lg:col-span-5 rounded-3xl bg-[#121218] border border-purple-500/30 p-5 space-y-3 text-xs">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-purple-300" />
              Configurer / Changer votre Agent Secret
            </h3>
            <p className="text-[11px] text-zinc-400">
              Personnalisez son nom, sa voix, son nom de code et ses directives. Les changements s’appliquent immédiatement.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-zinc-300 font-semibold">Nom de l’agent</span>
                <input
                  value={personaDraft.name}
                  onChange={(e) => setPersonaDraft((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl bg-black border border-zinc-700 px-3 py-2 text-white"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-zinc-300 font-semibold">Nom de code</span>
                <input
                  value={personaDraft.codename}
                  onChange={(e) => setPersonaDraft((p) => ({ ...p, codename: e.target.value }))}
                  className="w-full rounded-xl bg-black border border-zinc-700 px-3 py-2 text-white"
                />
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-zinc-300 font-semibold">Rôle</span>
              <input
                value={personaDraft.role}
                onChange={(e) => setPersonaDraft((p) => ({ ...p, role: e.target.value }))}
                className="w-full rounded-xl bg-black border border-zinc-700 px-3 py-2 text-white"
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-zinc-300 font-semibold">Voix Gemini TTS</span>
                <select
                  value={personaDraft.voice}
                  onChange={(e) =>
                    setPersonaDraft((p) => ({
                      ...p,
                      voice: e.target.value as SecretVoiceAgentConfig['voice'],
                    }))
                  }
                  className="w-full rounded-xl bg-black border border-zinc-700 px-3 py-2 text-white"
                >
                  <option value="Kore">Kore (posée, claire)</option>
                  <option value="Puck">Puck (dynamique)</option>
                  <option value="Charon">Charon (grave, autorité)</option>
                  <option value="Fenrir">Fenrir (énergique)</option>
                  <option value="Zephyr">Zephyr (douce, fluide)</option>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="text-zinc-300 font-semibold">Style vocal</span>
                <input
                  value={personaDraft.voiceStyle}
                  onChange={(e) => setPersonaDraft((p) => ({ ...p, voiceStyle: e.target.value }))}
                  className="w-full rounded-xl bg-black border border-zinc-700 px-3 py-2 text-white"
                />
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-zinc-300 font-semibold">Instructions secrètes & comportement</span>
              <textarea
                rows={4}
                value={personaDraft.instructions}
                onChange={(e) => setPersonaDraft((p) => ({ ...p, instructions: e.target.value }))}
                className="w-full rounded-xl bg-black border border-zinc-700 px-3 py-2 text-white resize-none"
              />
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={handleSavePersona}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                Enregistrer cet agent
              </button>
              <button
                type="button"
                onClick={() =>
                  void speakText(
                    `Test vocal réussi. Je suis ${personaDraft.name}, nom de code ${personaDraft.codename}, à votre écoute.`
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-purple-300" />
                Tester la voix
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: IA SUPRÊME & CATALOGUE PRIVÉ */}
      {subTab === 'catalog' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-[#121218] border border-zinc-800 p-5 space-y-4">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FFB800]" />
              Demander une nouvelle fonctionnalité ou action à l’IA Suprême
            </h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => toggleMicrophone('catalog')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-bold cursor-pointer shrink-0 ${
                  isListening ? 'bg-rose-500 text-white animate-pulse' : 'bg-zinc-800 hover:bg-zinc-700 text-white'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#1DB954]" />}
                Dicter
              </button>
              <input
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmitCatalogRequest();
                  }
                }}
                placeholder="Décrivez la fonctionnalité à concevoir ou l’action à exécuter en temps réel..."
                className="flex-1 rounded-2xl bg-black border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#1DB954]"
              />
              <button
                type="button"
                disabled={busy || !promptInput.trim()}
                onClick={() => void handleSubmitCatalogRequest()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#1DB954] hover:bg-[#1ed760] text-black text-sm font-black cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Plus className="w-4 h-4" />
                {busy ? 'Analyse…' : 'Ajouter au catalogue'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_SUPREME_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSubmitCatalogRequest(q)}
                  className="px-3 py-1.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] text-zinc-200 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'PROPOSED', 'IN_PROGRESS', 'EXECUTED', 'ARCHIVED'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  statusFilter === s
                    ? 'bg-white text-black'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white'
                }`}
              >
                {s === 'ALL'
                  ? `Tout (${featureRequests.length})`
                  : s === 'PROPOSED'
                    ? 'Proposé'
                    : s === 'IN_PROGRESS'
                      ? 'En cours'
                      : s === 'EXECUTED'
                        ? 'Exécuté'
                        : 'Archivé'}
              </button>
            ))}
          </div>

          {filteredRequests.length === 0 ? (
            <div className="rounded-3xl bg-[#121218] border border-zinc-800 p-8 text-center text-xs text-zinc-400">
              Aucune demande dans ce filtre. Échangez avec l’IA Suprême ci-dessus pour remplir votre catalogue privé.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredRequests.map((item) => (
                <div
                  key={item.id}
                  className="rounded-3xl bg-[#121218] border border-zinc-800 p-5 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-white">{item.title}</p>
                      <p className="text-[11px] text-purple-300 mt-0.5">
                        {item.category} · {ACTION_LABELS[item.actionType] || item.actionType}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${PRIORITY_STYLE[item.priority] || PRIORITY_STYLE.medium}`}>
                        {item.priority.toUpperCase()}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_STYLE[item.status]}`}>
                        {item.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-zinc-300 leading-relaxed">{item.aiReply}</p>

                  {item.executionPlan && item.executionPlan.length > 0 && (
                    <ul className="space-y-1 bg-black/40 border border-zinc-800 rounded-xl p-3 text-[11px] text-zinc-300">
                      {item.executionPlan.map((step, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="text-[#1DB954] font-bold">{idx + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {item.executionResult && (
                    <p className="text-[11px] text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-xl px-3 py-2">
                      {item.executionResult}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {item.status !== 'EXECUTED' && (
                      <button
                        type="button"
                        disabled={executingId === item.id}
                        onClick={() => void handleExecuteCatalogItem(item)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        {executingId === item.id
                          ? 'Exécution…'
                          : item.actionType === 'none'
                            ? 'Marquer en cours'
                            : 'Exécuter avec les agents'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void speakText(item.aiReply)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Lire
                    </button>
                    {item.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        onClick={() => void onUpdateFeatureStatus(item, 'ARCHIVED')}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" /> Archiver
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onDeleteFeatureRequest(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: PROGRAMMATION VOCALE D'ÉVÉNEMENTS */}
      {subTab === 'events' && (
        <div className="rounded-3xl bg-[#121218] border border-zinc-800 p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-[#FFB800]" />
              Créer & programmer un événement par la voix ou par texte
            </h3>
            <p className="text-xs text-zinc-400">
              Expliquez votre projet : l’IA conçoit la fiche complète, vous la lit à voix haute, puis les agents publient l’événement directement dans Sonora.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => toggleMicrophone('events')}
              className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-xs font-black cursor-pointer shrink-0 ${
                isListening ? 'bg-rose-500 text-white animate-pulse' : 'bg-purple-600 hover:bg-purple-500 text-white'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {isListening ? 'Arrêter' : 'Dicter mon projet'}
            </button>
            <textarea
              rows={2}
              value={eventPrompt}
              onChange={(e) => setEventPrompt(e.target.value)}
              placeholder="Ex. Organise la Nuit des Talents Afro à Dakar en septembre avec 3 catégories, vote du public et trophées officiels..."
              className="flex-1 rounded-2xl bg-black border border-zinc-700 px-4 py-3 text-sm text-white resize-none focus:outline-none focus:border-[#1DB954]"
            />
            <button
              type="button"
              disabled={busy || !eventPrompt.trim()}
              onClick={() => void handlePlanEvent()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#FFB800] hover:bg-amber-300 text-black text-sm font-black cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {busy ? 'Conception…' : 'Concevoir'}
            </button>
          </div>

          {lastEventDraft && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Programme généré par l’IA
                  </p>
                  <h4 className="text-lg font-black text-white">
                    {lastEventDraft.eventPlan?.title || lastEventDraft.featureTitle}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => void speakText(lastEventDraft.voiceReply || lastEventDraft.reply)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Écouter la présentation
                </button>
              </div>
              <p className="text-zinc-200 leading-relaxed">
                {lastEventDraft.eventPlan?.description || lastEventDraft.reply}
              </p>
              <div className="grid sm:grid-cols-3 gap-3 text-[11px]">
                <div className="rounded-xl bg-black/40 border border-zinc-800 p-3">
                  <span className="text-zinc-400 block">Lieu</span>
                  <strong className="text-white">
                    {[lastEventDraft.eventPlan?.city, lastEventDraft.eventPlan?.country].filter(Boolean).join(', ') || 'Afrique / En ligne'}
                  </strong>
                </div>
                <div className="rounded-xl bg-black/40 border border-zinc-800 p-3">
                  <span className="text-zinc-400 block">Date</span>
                  <strong className="text-white">{lastEventDraft.eventPlan?.dateLabel || 'À définir'}</strong>
                </div>
                <div className="rounded-xl bg-black/40 border border-zinc-800 p-3">
                  <span className="text-zinc-400 block">Récompenses</span>
                  <strong className="text-amber-200">{lastEventDraft.eventPlan?.prizes || 'Trophées & mise en avant'}</strong>
                </div>
              </div>
              {(lastEventDraft.eventPlan?.checklist || []).length > 0 && (
                <ul className="space-y-1 text-[11px] text-zinc-200 bg-black/30 rounded-xl p-3">
                  {lastEventDraft.eventPlan?.checklist?.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleLaunchPlannedEvent()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black font-black cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Publier & lancer l’événement dans Sonora
                </button>
                <button
                  type="button"
                  onClick={() => setLastEventDraft(null)}
                  className="px-4 py-2.5 rounded-full bg-zinc-800 text-zinc-200 font-semibold cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
