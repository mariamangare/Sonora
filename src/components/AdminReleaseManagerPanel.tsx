import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  GitCompare,
  Play,
  Plus,
  Rocket,
  RotateCcw,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  DevTestCheckResult,
  ReleaseCategory,
  ReleaseStatus,
  SonoraReleaseRecord,
} from '../types';

interface AdminReleaseManagerPanelProps {
  actorEmail: string;
  isFounder: boolean;
  releases: SonoraReleaseRecord[];
  onCreateRelease: (payload: {
    title: string;
    summary: string;
    category: ReleaseCategory;
    changesList: string[];
  }) => Promise<SonoraReleaseRecord>;
  onUpdateReleaseStatus: (
    release: SonoraReleaseRecord,
    nextStatus: ReleaseStatus,
    note: string,
    extra?: Partial<SonoraReleaseRecord>
  ) => Promise<void>;
  onRollbackRelease: (release: SonoraReleaseRecord) => Promise<void>;
}

const ALL_STATUSES: ReleaseStatus[] = [
  'DRAFT',
  'BUILDING',
  'TESTING',
  'STAGING',
  'AWAITING_APPROVAL',
  'DEPLOYING',
  'PUBLISHED',
  'FAILED',
  'ROLLED_BACK',
];

const CATEGORY_META: Record<ReleaseCategory, { label: string; cls: string }> = {
  content: { label: 'Contenu', cls: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200' },
  config: { label: 'Configuration', cls: 'bg-[#A855F7]/20 border-[#A855F7]/45 text-[#E9D5FF]' },
  source_code: { label: 'Code source', cls: 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200' },
};

const STATUS_STYLE: Record<ReleaseStatus, string> = {
  DRAFT: 'bg-white/10 text-white/80 border-white/20',
  BUILDING: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/35',
  TESTING: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/35',
  STAGING: 'bg-amber-500/20 text-amber-200 border-amber-400/35',
  STAGED: 'bg-amber-500/20 text-amber-200 border-amber-400/35',
  AWAITING_APPROVAL: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40',
  DEPLOYING: 'bg-blue-500/20 text-blue-200 border-blue-400/35',
  PUBLISHED: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  FAILED: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
  ROLLED_BACK: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
};

function inferCategory(r: SonoraReleaseRecord): ReleaseCategory {
  if (r.category) return r.category;
  if (r.engineType === 'development') return 'source_code';
  if (r.engineType === 'content') return 'content';
  return 'config';
}

export const AdminReleaseManagerPanel: React.FC<AdminReleaseManagerPanelProps> = ({
  actorEmail,
  isFounder,
  releases,
  onCreateRelease,
  onUpdateReleaseStatus,
  onRollbackRelease,
}) => {
  const [catFilter, setCatFilter] = useState<ReleaseCategory | 'all'>('all');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<ReleaseCategory>('config');
  const [changesText, setChangesText] = useState('');
  const [compareAId, setCompareAId] = useState('');
  const [compareBId, setCompareBId] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const filtered = useMemo(() => {
    if (catFilter === 'all') return releases;
    return releases.filter((r) => inferCategory(r) === catFilter);
  }, [releases, catFilter]);

  const compareA = releases.find((r) => r.id === compareAId) || releases[1] || null;
  const compareB = releases.find((r) => r.id === compareBId) || releases[0] || null;

  const counts = useMemo(
    () => ({
      content: releases.filter((r) => inferCategory(r) === 'content').length,
      config: releases.filter((r) => inferCategory(r) === 'config').length,
      source_code: releases.filter((r) => inferCategory(r) === 'source_code').length,
    }),
    [releases]
  );

  const handleCreate = async () => {
    if (!title.trim()) {
      setFeedback({ kind: 'err', text: 'Indiquez un titre pour la version.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const changesList = changesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await onCreateRelease({
        title: title.trim(),
        summary: summary.trim() || title.trim(),
        category,
        changesList: changesList.length ? changesList : [title.trim()],
      });
      setTitle('');
      setSummary('');
      setChangesText('');
      setFeedback({ kind: 'ok', text: `Version ${created.releaseTag} créée en statut DRAFT.` });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur création version.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRunTests = async (rel: SonoraReleaseRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      await onUpdateReleaseStatus(rel, 'TESTING', 'Exécution des vérifications serveur...');
      const resp = await fetch('/api/dev-engine/run-tests', { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Tests indisponibles.');
      const results: DevTestCheckResult[] = Array.isArray(data.results) ? data.results : [];
      await onUpdateReleaseStatus(
        rel,
        data.passed ? 'STAGING' : 'FAILED',
        data.passed ? 'Tests réussis → préproduction STAGING.' : 'Tests échoués → FAILED.',
        { testResults: results }
      );
      setFeedback({
        kind: data.passed ? 'ok' : 'err',
        text: data.passed
          ? `${rel.releaseTag} : tests validés (TypeScript + Règles Firestore), prêt en STAGING.`
          : `${rel.releaseTag} : échec des tests.`,
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur tests.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async (rel: SonoraReleaseRecord) => {
    if (!isFounder) {
      setFeedback({ kind: 'err', text: 'Autorisation fondateur requise pour publier cette version.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onUpdateReleaseStatus(rel, 'PUBLISHED', 'Publication autorisée par le fondateur.', {
        isLiveInProduction: true,
      });
      setFeedback({ kind: 'ok', text: `${rel.releaseTag} publiée et enregistrée dans l’historique.` });
    } finally {
      setBusy(false);
    }
  };

  const designDiffs = useMemo(() => {
    if (!compareA?.designSnapshot || !compareB?.designSnapshot) return [];
    const keys = Object.keys(compareB.designSnapshot) as Array<keyof typeof compareB.designSnapshot>;
    return keys
      .filter((k) => String(compareA.designSnapshot?.[k]) !== String(compareB.designSnapshot?.[k]))
      .map((k) => ({
        key: String(k),
        before: String(compareA.designSnapshot?.[k] ?? '—'),
        after: String(compareB.designSnapshot?.[k] ?? '—'),
      }));
  }, [compareA, compareB]);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-[#1B1233] via-[#130C26] to-[#0B0718] border-2 border-[#A855F7]/40 rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-[#A855F7]/20 border border-[#A855F7]/50 text-[#E9D5FF]">
                SONORA_RELEASE_MANAGER
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/75">
                SON-RELEASE-DESIGN-004 · 3 catégories séparées · 9 statuts
              </span>
            </div>
            <h2 className="text-2xl font-black text-white">Gestion centralisée des versions & publications</h2>
            <p className="text-sm text-white/70">
              Suivez séparément les modifications de <strong className="text-emerald-300">contenu</strong>, de{' '}
              <strong className="text-[#E9D5FF]">configuration</strong> (dont le Design System) et du{' '}
              <strong className="text-cyan-300">code source</strong>, avec comparaison, tests réels, validation fondateur et rollback.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="px-3 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-400/30">
              <div className="text-lg font-black text-emerald-200">{counts.content}</div>
              <div className="text-[10px] text-emerald-200/80">Contenu</div>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-[#A855F7]/15 border border-[#A855F7]/35">
              <div className="text-lg font-black text-[#E9D5FF]">{counts.config}</div>
              <div className="text-[10px] text-[#E9D5FF]/80">Config</div>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-cyan-500/10 border border-cyan-400/30">
              <div className="text-lg font-black text-cyan-200">{counts.source_code}</div>
              <div className="text-[10px] text-cyan-200/80">Code</div>
            </div>
          </div>
        </div>

        {/* 9 mandatory statuses legend */}
        <div className="flex flex-wrap gap-1.5 text-[10px]">
          {ALL_STATUSES.map((st) => (
            <span key={st} className={`px-2 py-0.5 rounded-full border font-mono ${STATUS_STYLE[st]}`}>
              {st}
            </span>
          ))}
        </div>

        {feedback && (
          <div
            className={`px-4 py-3 rounded-2xl border text-sm ${
              feedback.kind === 'ok'
                ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
                : 'bg-rose-500/10 border-rose-400/35 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* Create & Compare row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-[#120D22] border border-white/10 rounded-3xl p-5 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#C084FC]" /> Préparer une nouvelle version
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titre (ex. Refonte Promo Été)"
              className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReleaseCategory)}
              className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
            >
              <option value="content">1. Modification de contenu</option>
              <option value="config">2. Modification de configuration</option>
              <option value="source_code">3. Modification du code source</option>
            </select>
          </div>
          <input
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Description courte de la release"
            className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
          />
          <textarea
            rows={3}
            value={changesText}
            onChange={(e) => setChangesText(e.target.value)}
            placeholder="Liste des modifications (une par ligne)..."
            className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleCreate}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white text-sm font-bold disabled:opacity-40 cursor-pointer"
          >
            Créer la version (DRAFT)
          </button>
        </div>

        {/* Version Comparison */}
        <div className="bg-[#120D22] border border-white/10 rounded-3xl p-5 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-cyan-300" /> Comparer deux versions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={compareA?.id || ''}
              onChange={(e) => setCompareAId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
            >
              {releases.map((r) => (
                <option key={r.id} value={r.id}>{r.releaseTag} — {r.title}</option>
              ))}
            </select>
            <select
              value={compareB?.id || ''}
              onChange={(e) => setCompareBId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
            >
              {releases.map((r) => (
                <option key={r.id} value={r.id}>{r.releaseTag} — {r.title}</option>
              ))}
            </select>
          </div>
          {compareA && compareB ? (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-black/30 border border-white/10">
                  <div className="font-mono font-bold text-white">{compareA.releaseTag}</div>
                  <div className="text-white/60">{CATEGORY_META[inferCategory(compareA)].label} · {compareA.status}</div>
                  <div className="text-white/75 mt-1">{compareA.summary}</div>
                </div>
                <div className="p-3 rounded-2xl bg-black/30 border border-[#A855F7]/30">
                  <div className="font-mono font-bold text-[#E9D5FF]">{compareB.releaseTag}</div>
                  <div className="text-white/60">{CATEGORY_META[inferCategory(compareB)].label} · {compareB.status}</div>
                  <div className="text-white/75 mt-1">{compareB.summary}</div>
                </div>
              </div>
              {designDiffs.length > 0 && (
                <div className="p-3 rounded-2xl bg-black/40 border border-amber-400/25 space-y-1 max-h-32 overflow-y-auto">
                  <div className="font-bold text-amber-200">Différences Design System :</div>
                  {designDiffs.map((d) => (
                    <div key={d.key} className="font-mono text-[11px] flex flex-wrap gap-2">
                      <span className="text-white/70">{d.key}:</span>
                      <span className="text-rose-300">{d.before}</span>
                      <span className="text-white/40">→</span>
                      <span className="text-emerald-300">{d.after}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-white/45 py-6 text-center">Créez au moins 2 versions pour les comparer.</div>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'content', 'config', 'source_code'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-4 py-2 rounded-2xl border text-xs font-bold cursor-pointer ${
              catFilter === cat
                ? 'bg-[#A855F7]/25 border-[#A855F7] text-white'
                : 'bg-[#120D22] border-white/10 text-white/65 hover:text-white'
            }`}
          >
            {cat === 'all' ? `Toutes (${releases.length})` : CATEGORY_META[cat].label}
          </button>
        ))}
      </div>

      {/* Release List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-[#120D22] border border-white/10 rounded-3xl p-10 text-center text-sm text-white/50">
            Aucune version dans cette catégorie.
          </div>
        ) : (
          filtered.map((rel) => {
            const cat = inferCategory(rel);
            return (
              <div key={rel.id} className="bg-[#120D22] border border-white/10 rounded-3xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag className="w-4 h-4 text-[#C084FC]" />
                    <span className="font-mono font-bold text-white">{rel.releaseTag}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] border ${CATEGORY_META[cat].cls}`}>
                      {CATEGORY_META[cat].label}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono border ${STATUS_STYLE[rel.status]}`}>
                      {rel.status}
                    </span>
                    {rel.isLiveInProduction && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                        LIVE
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {rel.status === 'DRAFT' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onUpdateReleaseStatus(rel, 'BUILDING', 'Préparation de la build.')}
                        className="px-3 py-1 rounded-xl bg-indigo-500/20 border border-indigo-400/40 text-xs text-indigo-200 cursor-pointer"
                      >
                        Build
                      </button>
                    )}
                    {(rel.status === 'DRAFT' || rel.status === 'BUILDING') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRunTests(rel)}
                        className="px-3 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-xs text-cyan-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" /> Tester
                      </button>
                    )}
                    {(rel.status === 'STAGING' || rel.status === 'STAGED') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onUpdateReleaseStatus(rel, 'AWAITING_APPROVAL', 'Soumis à validation du fondateur.')}
                        className="px-3 py-1 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/40 text-xs text-fuchsia-200 flex items-center gap-1 cursor-pointer"
                      >
                        <ShieldCheck className="w-3 h-3" /> Soumettre
                      </button>
                    )}
                    {(rel.status === 'AWAITING_APPROVAL' || rel.status === 'STAGING' || rel.status === 'STAGED') && isFounder && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePublish(rel)}
                        className="px-3 py-1 rounded-xl bg-emerald-600 text-xs text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Rocket className="w-3 h-3" /> Publier
                      </button>
                    )}
                    {(rel.status === 'PUBLISHED' || rel.designSnapshot) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRollbackRelease(rel)}
                        className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-sm font-semibold text-white">{rel.title}</div>
                <p className="text-xs text-white/65">{rel.summary}</p>
                {rel.changesList && rel.changesList.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-white/70 space-y-0.5">
                    {rel.changesList.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                )}
                {rel.testResults && rel.testResults.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {rel.testResults.map((tr, i) => (
                      <span
                        key={i}
                        className={`px-2 py-0.5 rounded-lg border ${
                          tr.passed
                            ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                            : 'bg-rose-500/10 border-rose-400/30 text-rose-200'
                        }`}
                      >
                        {tr.passed ? <CheckCircle2 className="w-3 h-3 inline mr-1" /> : <AlertTriangle className="w-3 h-3 inline mr-1" />}
                        {tr.name}
                      </span>
                    ))}
                  </div>
                )}
                <div className="text-[11px] text-white/45 flex flex-wrap gap-3 pt-1 border-t border-white/5">
                  <span>Responsable : {rel.approvedByEmail}</span>
                  <span>Source : <span className="font-mono">{rel.sourceVersionId}</span></span>
                  <span>Validations : {rel.validationHistory?.length || 0}</span>
                  <span>Opérateur actif : {actorEmail}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
