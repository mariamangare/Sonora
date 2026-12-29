import React, { useMemo, useRef, useState } from 'react';
import {
  Bot,
  Cpu,
  Mic,
  MicOff,
  Plus,
  Send,
  Sparkles,
  Volume2,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import {
  AiCatalogAgent,
  AiCatalogDomain,
  SectorAgentResponse,
} from '../types';

interface AdminSectorOrchestratorPanelProps {
  actorEmail: string;
  agents: AiCatalogAgent[];
  platformContext: {
    currencyName: string;
    currencySymbol: string;
    workflowMode: string;
    tracksCount: number;
    usersCount: number;
    plansCount: number;
  };
  onSpawnSectorAgent: (agent: {
    name: string;
    domain: string;
    roleTitle: string;
    mission: string;
  }) => Promise<void>;
  onExecuteDirectAction: (
    actionType: string,
    payload: Record<string, unknown>
  ) => Promise<string>;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

const SECTOR_OPTIONS: Array<{ id: AiCatalogDomain; label: string }> = [
  { id: 'economy', label: 'Économie & Paiements' },
  { id: 'plans', label: 'Offres & Abonnements' },
  { id: 'ads', label: 'Publicité & Sponsors' },
  { id: 'ui_brand', label: 'Design & Identité' },
  { id: 'media', label: 'Médias, Catalogues & Live' },
  { id: 'moderation', label: 'Sécurité & Modération' },
  { id: 'awards', label: 'Trophées & Concours' },
  { id: 'support', label: 'Support & Messagerie' },
];

export const AdminSectorOrchestratorPanel: React.FC<AdminSectorOrchestratorPanelProps> = ({
  agents,
  platformContext,
  onSpawnSectorAgent,
  onExecuteDirectAction,
}) => {
  const [command, setCommand] = useState('');
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [supremeReply, setSupremeReply] = useState('');
  const [voiceReply, setVoiceReply] = useState('');
  const [responses, setResponses] = useState<SectorAgentResponse[]>([]);
  const [spawnedAgents, setSpawnedAgents] = useState<Array<{ name: string; domain: string; roleTitle: string; mission: string }>>([]);
  const [actionMsg, setActionMsg] = useState('');
  const [error, setError] = useState('');

  // Quick new sector creator
  const [newSectorLabel, setNewSectorLabel] = useState('');
  const [newSectorDomain, setNewSectorDomain] = useState<AiCatalogDomain>('media');
  const [newSectorAgentName, setNewSectorAgentName] = useState('');
  const recRef = useRef<SpeechRecLike | null>(null);

  const groupedBySector = useMemo(() => {
    const map: Record<string, AiCatalogAgent[]> = {};
    for (const a of agents) {
      const key = a.domain || 'support';
      if (!map[key]) map[key] = [];
      map[key].push(a);
    }
    return map;
  }, [agents]);

  const speakFrench = async (text: string) => {
    if (!text.trim()) return;
    try {
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: 'Kore' }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          await audio.play();
          return;
        }
      }
    } catch {
      // fallback to browser speechSynthesis
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    }
  };

  const toggleMic = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError('La dictée vocale n’est pas supportée par ce navigateur.');
      return;
    }
    const rec = new SR();
    rec.lang = 'fr-FR';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript) setCommand((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleDispatch = async () => {
    if (!command.trim()) return;
    setBusy(true);
    setError('');
    setActionMsg('');
    setResponses([]);
    setSpawnedAgents([]);
    try {
      const resp = await fetch('/api/ai/orchestrate-sectors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: command.trim(),
          agents: agents.map((a) => ({
            id: a.id,
            name: a.name,
            domain: a.domain,
            roleTitle: a.roleTitle,
          })),
          platformContext,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Erreur orchestrateur.');

      setSupremeReply(data.supremeReply || '');
      setVoiceReply(data.voiceReply || '');
      const srList: SectorAgentResponse[] = (Array.isArray(data.sectorResponses) ? data.sectorResponses : []).map(
        (item: { agentId: string; agentName: string; sector: string; reply: string; proposedAction: string }) => ({
          ...item,
          executed: true,
        })
      );
      setResponses(srList);

      const newList: Array<{ name: string; domain: string; roleTitle: string; mission: string }> =
        Array.isArray(data.newAgentsToSpawn) ? data.newAgentsToSpawn : [];
      if (newList.length > 0) {
        for (const na of newList) {
          await onSpawnSectorAgent(na);
        }
        setSpawnedAgents(newList);
      }

      if (data.directActionType && data.directActionType !== 'none') {
        const resMsg = await onExecuteDirectAction(data.directActionType, data.directActionPayload || {});
        setActionMsg(resMsg);
      }

      if (data.voiceReply) {
        void speakFrench(data.voiceReply);
      }
      setCommand('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur d’orchestration.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickCreateSector = async () => {
    if (!newSectorLabel.trim() || !newSectorAgentName.trim()) return;
    setBusy(true);
    setError('');
    try {
      await onSpawnSectorAgent({
        name: newSectorAgentName.trim(),
        domain: newSectorDomain,
        roleTitle: `Agent Chef de Secteur — ${newSectorLabel.trim()}`,
        mission: `Gérer, surveiller et exécuter toutes les décisions du secteur « ${newSectorLabel.trim()} » sous les ordres de l’Orchestrateur Suprême.`,
      });
      setActionMsg(`Nouveau secteur « ${newSectorLabel.trim()} » activé avec l’agent dédié « ${newSectorAgentName.trim()} ».`);
      setNewSectorLabel('');
      setNewSectorAgentName('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Création impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-[#261144] via-[#150B2E] to-[#0B0618] border-2 border-[#A855F7]/50 rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-[#A855F7]/25 border border-[#A855F7]/60 text-[#F3E8FF] flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" /> ORCHESTRATEUR SUPRÊME
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/75">
                Voix & Texte · Contrôle tous les agents par secteur
              </span>
            </div>
            <h2 className="text-2xl font-black text-white">Commandement central de tous les secteurs & agents</h2>
            <p className="text-sm text-white/70">
              Parlez ou écrivez comme avec un assistant exécutif de haut niveau : l’Orchestrateur transmet vos ordres à
              chaque catégorie d’agents, recueille leurs réponses et crée automatiquement des agents dédiés dès qu’un nouveau secteur apparaît.
            </p>
          </div>
          <div className="text-right text-xs text-white/60">
            <div>Agents actifs : <span className="text-white font-bold">{agents.length}</span></div>
            <div>Secteurs couverts : <span className="text-[#C084FC] font-bold">{Object.keys(groupedBySector).length}</span></div>
            <div>Paiement actif : <span className="text-emerald-300 font-bold">{platformContext.workflowMode}</span></div>
          </div>
        </div>

        {/* Voice / Text Command Bar */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={toggleMic}
            className={`px-4 py-3 rounded-2xl border font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${
              listening
                ? 'bg-rose-600 border-rose-400 text-white animate-pulse'
                : 'bg-black/40 border-white/15 text-white hover:border-[#A855F7]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {listening ? 'Écoute…' : 'Parler'}
          </button>
          <input
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !busy) void handleDispatch();
            }}
            placeholder="Ex. Crée un secteur Merchandising avec son agent et demande à tous les secteurs de préparer la promo..."
            className="flex-1 px-4 py-3 rounded-2xl bg-black/50 border border-white/20 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#A855F7]"
          />
          <button
            type="button"
            disabled={busy || !command.trim()}
            onClick={handleDispatch}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white text-sm font-black flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {busy ? 'Transmission…' : 'Ordonner'}
          </button>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-400/35 text-sm text-rose-200">{error}</div>
        )}
        {actionMsg && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-400/35 text-sm text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {actionMsg}
          </div>
        )}

        {supremeReply && (
          <div className="p-5 rounded-2xl bg-black/40 border border-[#A855F7]/35 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#E9D5FF] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Réponse de l’Orchestrateur Suprême
              </span>
              {voiceReply && (
                <button
                  type="button"
                  onClick={() => speakFrench(voiceReply)}
                  className="px-3 py-1 rounded-full bg-[#A855F7]/20 text-xs text-[#E9D5FF] flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Écouter
                </button>
              )}
            </div>
            <p className="text-sm text-white/90 whitespace-pre-wrap leading-relaxed">{supremeReply}</p>
          </div>
        )}

        {spawnedAgents.length > 0 && (
          <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-400/35 space-y-2 text-xs">
            <div className="font-bold text-cyan-200 flex items-center gap-1.5">
              <Zap className="w-4 h-4" /> Nouveaux agents automatiquement créés et assignés :
            </div>
            {spawnedAgents.map((na, i) => (
              <div key={i} className="text-white/85">
                • <strong>{na.name}</strong> ({na.domain}) — {na.roleTitle}
              </div>
            ))}
          </div>
        )}

        {responses.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {responses.map((r, i) => (
              <div key={i} className="p-4 rounded-2xl bg-black/35 border border-white/10 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-[#C084FC]" /> {r.agentName}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-white/70 font-mono text-[10px]">
                    {r.sector}
                  </span>
                </div>
                <p className="text-white/80">{r.reply}</p>
                <div className="text-emerald-300 font-semibold">Action : {r.proposedAction}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create New Sector + Dedicated Agent */}
      <div className="bg-[#120D22] border border-white/10 rounded-3xl p-6 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#C084FC]" /> Créer un nouveau secteur avec agent dédié
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <input
            value={newSectorLabel}
            onChange={(e) => setNewSectorLabel(e.target.value)}
            placeholder="Nom du secteur (ex. Billetterie VIP)"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <select
            value={newSectorDomain}
            onChange={(e) => setNewSectorDomain(e.target.value as AiCatalogDomain)}
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          >
            {SECTOR_OPTIONS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <input
            value={newSectorAgentName}
            onChange={(e) => setNewSectorAgentName(e.target.value)}
            placeholder="Nom de l’agent (ex. Agent Billetterie)"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <button
            type="button"
            disabled={busy || !newSectorLabel.trim() || !newSectorAgentName.trim()}
            onClick={handleQuickCreateSector}
            className="px-4 py-2.5 rounded-xl bg-[#9333EA] text-white font-bold disabled:opacity-40 cursor-pointer"
          >
            Activer le secteur
          </button>
        </div>

        {/* Live Matrix of Agents by Sector */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 pt-2">
          {Object.entries(groupedBySector).map(([sector, list]) => (
            <div key={sector} className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-2 text-xs">
              <div className="font-mono font-bold text-[#C084FC] uppercase">{sector} ({list.length})</div>
              {list.map((ag) => (
                <div key={ag.id} className="p-2 rounded-xl bg-white/5 space-y-0.5">
                  <div className="font-semibold text-white">{ag.name}</div>
                  <div className="text-[11px] text-white/55 truncate">{ag.roleTitle}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
