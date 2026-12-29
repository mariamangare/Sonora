import React, { useState } from 'react';
import {
  Activity,
  Award,
  Bot,
  CheckCircle2,
  Clock,
  Loader2,
  PlayCircle,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { AiAgentLog, AiAutopilotConfig, MusicChart, MusicStyle, Track } from '../types';

interface AdminAiAgentsPanelProps {
  tracks: Track[];
  charts: MusicChart[];
  musicStyles: MusicStyle[];
  currencySymbol?: string;
  usersCount: number;
  pendingPayments: number;
  pendingVerifications: number;
  sponsorsCount: number;
  autopilot: AiAutopilotConfig;
  agentLogs: AiAgentLog[];
  onSaveChart: (chart: MusicChart) => Promise<void>;
  onSaveAutopilot: (cfg: AiAutopilotConfig) => Promise<void>;
  onAddAgentLog: (log: Omit<AiAgentLog, 'id' | 'createdAt'>) => Promise<void>;
}

interface TalentSpotlight {
  artistName: string;
  trackTitle: string;
  reason: string;
  action: string;
}

interface GrantProposal {
  title: string;
  amountLabel: string;
  eligibility: string;
  objective: string;
  targetArtist?: string;
}

const RANKING_AGENTS = [
  {
    id: 'trace_global',
    name: 'Agent Chef d’Antenne (Global)',
    desc: 'Classe le Top Hits Global façon Trace Africa, couronne le #1 et rédige le script d’annonce vocale.',
    defaultCategory: 'Global',
  },
  {
    id: 'category_ranker',
    name: 'Agent Classement par Catégorie',
    desc: 'Analyse une catégorie précise parmi vos styles musicaux pour générer son Top officiel.',
    defaultCategory: 'Afrobeats',
  },
  {
    id: 'discovery_radar',
    name: 'Agent Révélation & Nouveaux Talents',
    desc: 'Met en avant les nouveaux talents grâce au ratio favoris/écoutes et à la rétention d’écoute.',
    defaultCategory: 'Révélations',
  },
  {
    id: 'boost_advisor',
    name: 'Agent Stratégie & Boost',
    desc: 'Identifie les titres les plus rentables à mettre en avant dans le Catalogue de Boost.',
    defaultCategory: 'Potentiel Boost',
  },
];

const OPS_AGENTS = [
  {
    id: 'ops_talents',
    name: 'Agent Mise en Avant Nouveaux Talents',
    desc: 'Repère les jeunes talents prometteurs sur Sonora et recommande des mises en avant éditoriales.',
  },
  {
    id: 'ops_grants',
    name: 'Agent Propositions de Bourses',
    desc: 'Conçoit des programmes de bourses et soutiens financiers adaptés aux artistes émergents.',
  },
  {
    id: 'ops_health',
    name: 'Responsable Supervision 24/7',
    desc: 'Analyse la santé globale de Sonora, les validations en attente et les priorités opérationnelles.',
  },
  {
    id: 'ops_moderation',
    name: 'Agent Modération & Sécurité',
    desc: 'Vérifie la cohérence des dépôts, comptes et vérifications artiste en attente.',
  },
  {
    id: 'ops_sponsors',
    name: 'Agent Sponsors & Revenus',
    desc: 'Suggère des campagnes publicitaires et partenariats rentables tout en gardant Sonora gratuit.',
  },
  {
    id: 'ops_styles',
    name: 'Agent Veille Styles Futurs',
    desc: 'Repère les nouveaux styles musicaux émergents à ajouter pour préparer l’avenir.',
  },
];

export const AdminAiAgentsPanel: React.FC<AdminAiAgentsPanelProps> = ({
  tracks,
  charts,
  musicStyles,
  currencySymbol = 'FCFA',
  usersCount,
  pendingPayments,
  pendingVerifications,
  sponsorsCount,
  autopilot,
  agentLogs,
  onSaveChart,
  onSaveAutopilot,
  onAddAgentLog,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(musicStyles[0]?.name || 'Afrobeats');
  const [runningAgent, setRunningAgent] = useState<string | null>(null);
  const [previewChart, setPreviewChart] = useState<MusicChart | null>(null);
  const [opsResult, setOpsResult] = useState<{
    agentName: string;
    summary: string;
    status: 'ok' | 'warning' | 'action';
    recommendations: string[];
    suggestedNewStyles?: string[];
    talentSpotlights?: TalentSpotlight[];
    grantProposals?: GrantProposal[];
  } | null>(null);
  const [error, setError] = useState('');

  const runRankingAgent = async (agentId: string, category: string) => {
    setRunningAgent(agentId);
    setError('');
    try {
      const resp = await fetch('/api/ai/rank-charts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentType: agentId, category, tracks }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Erreur de l’agent IA.');

      const safeCatId = category.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const generated: MusicChart = {
        id: `chart_${safeCatId}`,
        category,
        chartTitle: String(data.chartTitle || `Top ${category}`).slice(0, 140),
        editorialSummary: String(data.editorialSummary || '').slice(0, 600),
        voiceAnnouncement: String(data.voiceAnnouncement || '').slice(0, 600),
        winnerTrackId: String(data.winnerTrackId || tracks[0]?.id || ''),
        winnerReason: String(data.winnerReason || '').slice(0, 400),
        agentType: agentId,
        entries: Array.isArray(data.entries) ? data.entries.slice(0, 15) : [],
      };
      setPreviewChart(generated);
      await onAddAgentLog({
        agentId,
        agentName: `Classement IA (${category})`,
        summary: `Nouveau Top généré : « ${generated.chartTitle} » (${generated.entries.length} titres).`,
        status: 'ok',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de l’exécution IA.');
    } finally {
      setRunningAgent(null);
    }
  };

  const runOpsAgent = async (agentId: string, agentName: string) => {
    setRunningAgent(agentId);
    setError('');
    try {
      const resp = await fetch('/api/ai/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId,
          currencySymbol,
          tracksCount: tracks.length,
          usersCount,
          pendingPayments,
          pendingVerifications,
          sponsorsCount,
          upcomingStyles: musicStyles.filter((s) => s.isUpcoming).map((s) => s.name),
          emergingTracks: tracks.slice(0, 15).map((t) => ({
            title: t.title,
            artistName: t.artistName,
            genre: t.genre,
            playsCount: t.playsCount,
            likesCount: t.likesCount,
            retentionPct: t.retentionPct,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Erreur de l’agent opérationnel.');

      const status: 'ok' | 'warning' | 'action' =
        data.status === 'warning' || data.status === 'action' ? data.status : 'ok';

      setOpsResult({
        agentName,
        summary: String(data.summary || ''),
        status,
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
        suggestedNewStyles: Array.isArray(data.suggestedNewStyles) ? data.suggestedNewStyles : [],
        talentSpotlights: Array.isArray(data.talentSpotlights) ? data.talentSpotlights : [],
        grantProposals: Array.isArray(data.grantProposals) ? data.grantProposals : [],
      });

      await onAddAgentLog({
        agentId,
        agentName,
        summary: String(data.summary || 'Analyse effectuée.').slice(0, 750),
        status,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de l’agent opérationnel.');
    } finally {
      setRunningAgent(null);
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#1db954]" />
            Agents IA 24h/24, Nouveaux Talents & Bourses
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Pilotez vos classements musicaux, la mise en avant des nouveaux talents et les propositions de bourses artistes.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-[#121212] border border-zinc-800 rounded-xl px-4 py-2.5">
          <Clock className="w-4 h-4 text-[#1db954]" />
          <div className="text-xs">
            <p className="font-bold text-white">Mode autonome 24h/24</p>
            <p className="text-zinc-500">
              {autopilot.autopilotEnabled
                ? `Actif · cycle ${autopilot.intervalMinutes} min`
                : 'En pause'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onSaveAutopilot({
                ...autopilot,
                autopilotEnabled: !autopilot.autopilotEnabled,
              })
            }
            className={autopilot.autopilotEnabled ? 'btn-spotify px-3.5 py-1.5 text-xs' : 'btn-studio px-3.5 py-1.5 text-xs'}
          >
            {autopilot.autopilotEnabled ? 'Actif' : 'Activer'}
          </button>
        </div>
      </div>

      {/* Operational Agents incl. New Talents & Grants/Bourses */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
          <Activity className="w-4 h-4 text-[#1db954]" />
          Équipe d’agents opérationnels
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {OPS_AGENTS.map((ag) => (
            <div
              key={ag.id}
              className="bg-[#121212] border border-zinc-800 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  {ag.id === 'ops_talents' && <Star className="w-4 h-4 text-amber-400 shrink-0" />}
                  {ag.id === 'ops_grants' && <Award className="w-4 h-4 text-[#1db954] shrink-0" />}
                  <span>{ag.name}</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{ag.desc}</p>
              </div>
              <button
                type="button"
                disabled={Boolean(runningAgent)}
                onClick={() => runOpsAgent(ag.id, ag.name)}
                className="btn-studio py-2 px-3 text-xs w-full"
              >
                {runningAgent === ag.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Exécution...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#1db954]" /> Lancer l’agent
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {opsResult && (
        <div className="bg-[#121212] border border-[#1db954]/40 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1db954]">{opsResult.agentName}</h3>
            <span className="text-xs font-semibold text-zinc-400 uppercase">{opsResult.status}</span>
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed">{opsResult.summary}</p>

          {opsResult.talentSpotlights && opsResult.talentSpotlights.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5" /> Nouveaux talents mis en avant
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {opsResult.talentSpotlights.map((t, i) => (
                  <div key={i} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-1">
                    <p className="text-sm font-bold text-white">{t.artistName}</p>
                    <p className="text-xs text-[#1db954]">Titre phare : {t.trackTitle}</p>
                    <p className="text-xs text-zinc-400">{t.reason}</p>
                    <p className="text-xs text-zinc-200 font-medium pt-1">Action : {t.action}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {opsResult.grantProposals && opsResult.grantProposals.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#1db954] flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" /> Propositions de bourses & soutiens
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {opsResult.grantProposals.map((g, i) => (
                  <div key={i} className="bg-zinc-950 border border-[#1db954]/30 rounded-xl p-3.5 space-y-1.5">
                    <p className="text-sm font-bold text-white">{g.title}</p>
                    <p className="text-sm font-mono font-bold text-[#1db954]">{g.amountLabel}</p>
                    {g.targetArtist && (
                      <p className="text-xs text-amber-300">Cible : {g.targetArtist}</p>
                    )}
                    <p className="text-xs text-zinc-400">Critères : {g.eligibility}</p>
                    <p className="text-xs text-zinc-300">{g.objective}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {opsResult.recommendations.length > 0 && (
            <ul className="space-y-1 text-xs text-zinc-300 list-disc list-inside">
              {opsResult.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          )}
          {opsResult.suggestedNewStyles && opsResult.suggestedNewStyles.length > 0 && (
            <p className="text-xs text-amber-300">
              Styles futurs recommandés : {opsResult.suggestedNewStyles.join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Trace-style Ranking Agents */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" />
            Agents de Classement Musical (Top Hits)
          </p>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          >
            {musicStyles.slice(0, 35).map((st) => (
              <option key={st.id} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {RANKING_AGENTS.map((ag) => {
            const isLoading = runningAgent === ag.id;
            const targetCat = ag.id === 'category_ranker' ? selectedCategory : ag.defaultCategory;
            return (
              <div
                key={ag.id}
                className="bg-[#121212] border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-white">{ag.name}</h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{ag.desc}</p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(runningAgent)}
                  onClick={() => runRankingAgent(ag.id, targetCat)}
                  className="btn-spotify py-2.5 px-4 text-xs w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Analyse IA...
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4" /> Lancer sur « {targetCat} »
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      {previewChart && (
        <div className="bg-[#121212] border border-[#1db954]/50 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1db954] inline-flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                Classement prêt · {previewChart.category}
              </p>
              <h3 className="text-lg font-bold text-white mt-0.5">{previewChart.chartTitle}</h3>
              <p className="text-xs text-zinc-400 mt-1">{previewChart.editorialSummary}</p>
            </div>
            <button
              onClick={async () => {
                await onSaveChart(previewChart);
                setPreviewChart(null);
              }}
              className="btn-spotify px-5 py-2 text-xs"
            >
              <CheckCircle2 className="w-4 h-4" /> Publier
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {previewChart.entries.map((e) => {
              const trk = tracks.find((t) => t.id === e.trackId);
              return (
                <div
                  key={e.rank}
                  className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-zinc-800/60"
                >
                  <span className="font-semibold text-white truncate">
                    #{e.rank} · {trk?.title || e.trackId}
                  </span>
                  <span className="font-mono text-zinc-300 shrink-0">
                    {e.movement} · {Math.round(e.score)}/100
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-400">Classements publiés ({charts.length})</p>
          <div className="space-y-2">
            {charts.map((c) => (
              <div key={c.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
                <p className="text-xs text-[#1db954] font-semibold">{c.category}</p>
                <p className="text-sm font-bold text-white truncate">{c.chartTitle}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-400">Journal des agents</p>
          <div className="space-y-2 max-h-60 overflow-y-auto sonora-scroll">
            {agentLogs.length === 0 ? (
              <p className="text-xs text-zinc-500">Aucune opération enregistrée.</p>
            ) : (
              agentLogs.slice(0, 12).map((log) => (
                <div key={log.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs">
                  <p className="font-bold text-white">{log.agentName}</p>
                  <p className="text-zinc-400 mt-0.5">{log.summary}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
