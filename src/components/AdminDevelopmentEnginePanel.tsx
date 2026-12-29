import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  FileCode,
  FolderGit2,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Terminal,
  XCircle,
  Sparkles,
  MessageSquareWarning,
  Layers,
} from 'lucide-react';
import {
  DevChangeLifecycleStatus,
  DevChangeRecord,
  DevTestCheckResult,
  SonoraReleaseRecord,
} from '../types';

interface RepoFileInfo {
  path: string;
  size: number;
  lines: number;
  ext: string;
}

interface RepoSummary {
  repoName: string;
  version: string;
  dependencyCount: number;
  totalFiles: number;
  totalLines: number;
  totalBytes: number;
  git: {
    available: boolean;
    branch?: string;
    commits: Array<{ hash: string; date: string; message: string }>;
  };
  architecture: Array<{ layer: string; entry: string; role: string }>;
  files: RepoFileInfo[];
}

interface AdminDevelopmentEnginePanelProps {
  actorEmail: string;
  isFounder: boolean;
  changes: DevChangeRecord[];
  releases: SonoraReleaseRecord[];
  onCreateChange: (payload: {
    title: string;
    reason: string;
    moduleName: string;
    riskLevel: DevChangeRecord['riskLevel'];
    affectedFiles: string[];
    patchSummary: string;
    patchDiff: string;
    identifiedRisks: string[];
    rollbackPlan: string;
  }) => Promise<DevChangeRecord>;
  onUpdateChange: (id: string, patch: Partial<DevChangeRecord>, historyNote: string) => Promise<void>;
  onRecordDevRelease: (change: DevChangeRecord, status: SonoraReleaseRecord['status'], notes: string) => Promise<void>;
}

const LIFECYCLE_ORDER: DevChangeLifecycleStatus[] = [
  'CHANGE_REQUESTED',
  'ANALYSIS',
  'CODE_PATCH_CREATED',
  'DIFF_REVIEW',
  'TESTING',
  'STAGING',
  'AWAITING_APPROVAL',
  'DEPLOYING',
  'PUBLISHED',
];

const STATUS_META: Record<DevChangeLifecycleStatus, { label: string; cls: string }> = {
  CHANGE_REQUESTED: { label: 'CHANGE_REQUESTED', cls: 'bg-white/10 text-white/80 border-white/20' },
  ANALYSIS: { label: 'ANALYSIS', cls: 'bg-sky-500/15 text-sky-200 border-sky-400/30' },
  CODE_PATCH_CREATED: { label: 'CODE_PATCH_CREATED', cls: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/30' },
  DIFF_REVIEW: { label: 'DIFF_REVIEW', cls: 'bg-violet-500/15 text-violet-200 border-violet-400/30' },
  TESTING: { label: 'TESTING', cls: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30' },
  STAGING: { label: 'STAGING', cls: 'bg-amber-500/15 text-amber-200 border-amber-400/30' },
  AWAITING_APPROVAL: { label: 'AWAITING_APPROVAL', cls: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40' },
  DEPLOYING: { label: 'DEPLOYING', cls: 'bg-blue-500/20 text-blue-200 border-blue-400/40' },
  PUBLISHED: { label: 'PUBLISHED', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  FAILED: { label: 'FAILED', cls: 'bg-rose-500/20 text-rose-200 border-rose-400/40' },
  ROLLED_BACK: { label: 'ROLLED_BACK', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
};

type DevSubTab = 'repo' | 'changes' | 'approval' | 'tests';

export const AdminDevelopmentEnginePanel: React.FC<AdminDevelopmentEnginePanelProps> = ({
  actorEmail,
  isFounder,
  changes,
  releases,
  onCreateChange,
  onUpdateChange,
  onRecordDevRelease,
}) => {
  const [subTab, setSubTab] = useState<DevSubTab>('changes');
  const [repo, setRepo] = useState<RepoSummary | null>(null);
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [selectedFilePath, setSelectedFilePath] = useState('');
  const [fileContent, setFileContent] = useState<{ path: string; totalLines: number; truncated: boolean; content: string } | null>(null);
  const [fileSearch, setFileSearch] = useState('');

  // Change request form
  const [title, setTitle] = useState('');
  const [reason, setReason] = useState('');
  const [moduleName, setModuleName] = useState('Interface & Lecteur');
  const [filesInput, setFilesInput] = useState('src/App.tsx');
  const [selectedChangeId, setSelectedChangeId] = useState('');
  const [founderComment, setFounderComment] = useState('');

  // Tests
  const [testResults, setTestResults] = useState<DevTestCheckResult[]>([]);
  const [lastTestAt, setLastTestAt] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const selectedChange = useMemo(
    () => changes.find((c) => c.id === selectedChangeId) || changes[0] || null,
    [changes, selectedChangeId]
  );

  const awaitingApproval = useMemo(
    () => changes.filter((c) => c.status === 'AWAITING_APPROVAL' || c.status === 'STAGING' || c.status === 'DIFF_REVIEW'),
    [changes]
  );

  const devReleases = useMemo(
    () => releases.filter((r) => r.engineType === 'development'),
    [releases]
  );

  const filteredFiles = useMemo(() => {
    if (!repo) return [];
    const q = fileSearch.trim().toLowerCase();
    return q ? repo.files.filter((f) => f.path.toLowerCase().includes(q)) : repo.files;
  }, [repo, fileSearch]);

  const loadRepo = async () => {
    setRepoLoading(true);
    setRepoError(null);
    try {
      const resp = await fetch('/api/dev-engine/repo');
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Impossible de lire le dépôt.');
      setRepo(data);
    } catch (e) {
      setRepoError(e instanceof Error ? e.message : 'Erreur lecture dépôt.');
    } finally {
      setRepoLoading(false);
    }
  };

  useEffect(() => {
    loadRepo();
  }, []);

  const openFile = async (relPath: string) => {
    setSelectedFilePath(relPath);
    try {
      const resp = await fetch(`/api/dev-engine/file?path=${encodeURIComponent(relPath)}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Erreur lecture fichier.');
      setFileContent({
        path: data.path,
        totalLines: data.totalLines,
        truncated: data.truncated,
        content: data.content,
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Lecture fichier impossible.' });
    }
  };

  const handleSubmitChange = async () => {
    if (!title.trim() || !reason.trim()) {
      setFeedback({ kind: 'err', text: 'Indiquez un titre et la raison technique de la modification.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const affected = filesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await onCreateChange({
        title: title.trim(),
        reason: reason.trim(),
        moduleName,
        riskLevel: affected.some((f) => f.includes('firestore.rules') || f === 'server.ts') ? 'high' : 'medium',
        affectedFiles: affected.length > 0 ? affected : ['src/App.tsx'],
        patchSummary: 'Demande enregistrée, en attente d’analyse technique.',
        patchDiff: '',
        identifiedRisks: [],
        rollbackPlan: 'Retour au dernier commit git validé avant application.',
      });
      setSelectedChangeId(created.id);
      setTitle('');
      setReason('');
      setFeedback({ kind: 'ok', text: `Demande ${created.changeCode} créée en état CHANGE_REQUESTED.` });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur création demande.' });
    } finally {
      setBusy(false);
    }
  };

  const handleAnalyze = async (chg: DevChangeRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      await onUpdateChange(chg.id, { status: 'ANALYSIS' }, 'Démarrage de l’analyse technique des fichiers.');
      const resp = await fetch('/api/dev-engine/analyze-change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: chg.title,
          reason: chg.reason,
          moduleName: chg.moduleName,
          affectedFiles: chg.affectedFiles,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Analyse impossible.');
      await onUpdateChange(
        chg.id,
        {
          status: 'CODE_PATCH_CREATED',
          riskLevel: data.riskLevel || chg.riskLevel,
          patchSummary: data.patchSummary || chg.patchSummary,
          patchDiff: data.patchDiff || chg.patchDiff,
          identifiedRisks: Array.isArray(data.identifiedRisks) ? data.identifiedRisks : chg.identifiedRisks,
          rollbackPlan: data.rollbackPlan || chg.rollbackPlan,
          affectedFiles: Array.isArray(data.recommendedFiles) && data.recommendedFiles.length > 0
            ? data.recommendedFiles
            : chg.affectedFiles,
        },
        `Patch préparé (mode ${data.mode === 'gemini' ? 'IA Gemini' : 'analyse statique'}).`
      );
      setFeedback({
        kind: 'ok',
        text: `Analyse terminée pour ${chg.changeCode} → CODE_PATCH_CREATED (non appliqué au dépôt tant que le fondateur n’a pas validé).`,
      });
    } catch (e) {
      await onUpdateChange(
        chg.id,
        { status: 'FAILED', errors: [e instanceof Error ? e.message : 'Erreur analyse'] },
        'Échec lors de l’analyse.'
      );
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur analyse.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRunRealTests = async (targetChange?: DevChangeRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      if (targetChange) {
        await onUpdateChange(targetChange.id, { status: 'TESTING' }, 'Exécution réelle de tsc --noEmit et eslint firestore.rules.');
      }
      const resp = await fetch('/api/dev-engine/run-tests', { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Exécution des tests impossible.');
      const results: DevTestCheckResult[] = Array.isArray(data.results) ? data.results : [];
      setTestResults(results);
      setLastTestAt(data.checkedAt || new Date().toISOString());

      if (targetChange) {
        const failedErrors = results.filter((r) => !r.passed).map((r) => `${r.name} (code ${r.exitCode}) : ${r.outputPreview.slice(0, 200)}`);
        await onUpdateChange(
          targetChange.id,
          {
            status: data.passed ? 'AWAITING_APPROVAL' : 'FAILED',
            testResults: results,
            errors: failedErrors,
            stagingNotes: data.passed
              ? 'Vérifications TypeScript & ESLint Firestore réussies. Prêt pour validation finale du fondateur.'
              : 'Des erreurs ont été détectées par les vérifications automatisées.',
          },
          data.passed
            ? 'Tests réels réussis → soumis à validation fondateur (AWAITING_APPROVAL).'
            : 'Tests réels échoués → FAILED.'
        );
      }

      setFeedback({
        kind: data.passed ? 'ok' : 'err',
        text: data.passed
          ? 'Tests réels réussis (TypeScript + Règles Firestore ESLint : exit 0).'
          : 'Un ou plusieurs tests réels ont échoué. Consultez les détails ci-dessous.',
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur exécution tests.' });
    } finally {
      setBusy(false);
    }
  };

  const handleFounderDecision = async (
    chg: DevChangeRecord,
    decision: 'accepted' | 'rejected' | 'revision_requested'
  ) => {
    if (!isFounder) {
      setFeedback({ kind: 'err', text: 'Seul le fondateur peut approuver, refuser ou demander une correction.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const now = new Date().toISOString();
      if (decision === 'accepted') {
        await onUpdateChange(
          chg.id,
          {
            status: 'STAGING',
            founderDecision: 'accepted',
            founderComment: founderComment.trim() || 'Approuvé par le fondateur pour déploiement via GitHub / Publier.',
            founderReviewedBy: actorEmail,
            founderReviewedAt: now,
            isLiveDeployed: false,
          },
          'Approuvé par le fondateur — prêt en STAGING (déploiement réel requis via GitHub / Publier).'
        );
        await onRecordDevRelease(
          chg,
          'STAGED',
          'Approuvé par le fondateur. En attente de fusion et publication réelle du dépôt.'
        );
        setFeedback({
          kind: 'ok',
          text: `${chg.changeCode} approuvé par le fondateur et placé en STAGING (honnêteté technique : le patch reste hors production tant que le code n’est pas déployé).`,
        });
      } else if (decision === 'revision_requested') {
        await onUpdateChange(
          chg.id,
          {
            status: 'DIFF_REVIEW',
            founderDecision: 'revision_requested',
            founderComment: founderComment.trim() || 'Correction demandée avant publication.',
            founderReviewedBy: actorEmail,
            founderReviewedAt: now,
          },
          'Correction demandée par le fondateur.'
        );
        setFeedback({ kind: 'ok', text: `Correction demandée sur ${chg.changeCode}.` });
      } else {
        await onUpdateChange(
          chg.id,
          {
            status: 'FAILED',
            founderDecision: 'rejected',
            founderComment: founderComment.trim() || 'Refusé par le fondateur.',
            founderReviewedBy: actorEmail,
            founderReviewedAt: now,
          },
          'Refusé par le fondateur.'
        );
        setFeedback({ kind: 'err', text: `${chg.changeCode} refusé par le fondateur.` });
      }
      setFounderComment('');
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur validation fondateur.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRollbackChange = async (chg: DevChangeRecord) => {
    setBusy(true);
    try {
      await onUpdateChange(
        chg.id,
        { status: 'ROLLED_BACK', isLiveDeployed: false },
        'Marqué ROLLED_BACK — utiliser Git pour restaurer la révision précédente si déployé.'
      );
      await onRecordDevRelease(chg, 'ROLLED_BACK', 'Rollback technique enregistré dans SONORA_RELEASE_MANAGER.');
      setFeedback({ kind: 'ok', text: `${chg.changeCode} basculé en ROLLED_BACK.` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Strict Separation Banner */}
      <div className="bg-gradient-to-br from-[#0E1E2E] via-[#0B1624] to-[#0A0F1D] border-2 border-cyan-500/40 rounded-3xl p-6 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200">
                SONORA_DEVELOPMENT_ENGINE
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/75">
                SON-ENGINE-004 · Évolutions techniques & code source
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200">
                Distinct de SONORA_CONTROL_ENGINE
              </span>
            </div>
            <h2 className="text-2xl font-black text-white">Atelier d’ingénierie, revue de patches & validation fondateur</h2>
            <p className="text-sm text-white/70">
              Inspecte réellement le dépôt, l’architecture, les fichiers sources et exécute les vrais tests
              (<code className="text-cyan-300">tsc --noEmit</code>, <code className="text-cyan-300">eslint firestore.rules</code>).
              <strong className="text-white"> Transparence absolue :</strong> aucun patch n’est annoncé comme « publié en production »
              s’il n’a pas été réellement fusionné et déployé via GitHub / Publier.
            </p>
          </div>
          <div className="text-right text-xs text-white/60 space-y-1">
            <div>Fichiers inspectés : <span className="text-white font-semibold">{repo?.totalFiles ?? '…'}</span></div>
            <div>Lignes de code : <span className="text-cyan-300 font-semibold">{repo?.totalLines.toLocaleString('fr-FR') ?? '…'}</span></div>
            <div>Branche Git : <span className="text-white font-mono">{repo?.git.available ? repo.git.branch : 'hors git'}</span></div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              { id: 'changes', label: `Demandes & Cycle de vie (${changes.length})`, icon: GitPullRequest },
              { id: 'approval', label: `Validation Fondateur (${awaitingApproval.length})`, icon: ShieldCheck },
              { id: 'repo', label: 'Dépôt, Architecture & Fichiers', icon: FolderGit2 },
              { id: 'tests', label: 'Tests réels & Releases Dev', icon: Terminal },
            ] as Array<{ id: DevSubTab; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                  subTab === t.id
                    ? 'bg-cyan-500/25 border-cyan-400 text-white'
                    : 'bg-black/30 border-white/10 text-white/70 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`mt-4 px-4 py-3 rounded-2xl border text-sm ${
              feedback.kind === 'ok'
                ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
                : 'bg-rose-500/10 border-rose-400/35 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* SUBTAB 1: CHANGES & 11-STATE LIFECYCLE */}
      {subTab === 'changes' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-1 bg-[#0E1624] border border-white/10 rounded-3xl p-5 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Code2 className="w-5 h-5 text-cyan-300" /> Nouvelle demande technique
            </h3>
            <div className="space-y-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Titre (ex. Optimiser le lecteur hors-ligne)"
                className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
              />
              <select
                value={moduleName}
                onChange={(e) => setModuleName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
              >
                <option>Interface & Lecteur</option>
                <option>Paiements & Finance</option>
                <option>Sécurité & Firestore Rules</option>
                <option>Serveur Express & IA</option>
                <option>Messagerie & Support</option>
                <option>PWA & Performance</option>
              </select>
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Raison technique précise, comportement attendu et critères de test..."
                className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
              />
              <input
                value={filesInput}
                onChange={(e) => setFilesInput(e.target.value)}
                placeholder="Fichiers concernés (séparés par des virgules)"
                className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-xs font-mono text-white"
              />
              <button
                type="button"
                onClick={handleSubmitChange}
                disabled={busy}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-bold disabled:opacity-40 cursor-pointer"
              >
                Créer (CHANGE_REQUESTED)
              </button>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2 max-h-96 overflow-y-auto">
              {changes.map((c) => {
                const meta = STATUS_META[c.status];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedChangeId(c.id)}
                    className={`w-full text-left p-3 rounded-2xl border transition cursor-pointer ${
                      selectedChange?.id === c.id
                        ? 'bg-cyan-500/15 border-cyan-400/50'
                        : 'bg-black/25 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-cyan-300 font-bold">{c.changeCode}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] border ${meta.cls}`}>{meta.label}</span>
                    </div>
                    <div className="text-sm font-semibold text-white mt-1 truncate">{c.title}</div>
                    <div className="text-[11px] text-white/50 mt-0.5">{c.moduleName}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-2 bg-[#0E1624] border border-white/10 rounded-3xl p-6 space-y-5">
            {!selectedChange ? (
              <div className="text-center text-sm text-white/50 py-16">
                Sélectionnez ou créez une demande technique pour suivre son cycle complet en 11 états.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-cyan-300">{selectedChange.changeCode}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs border ${STATUS_META[selectedChange.status].cls}`}>
                        {selectedChange.status}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-white/10 text-white/75 border border-white/15">
                        {selectedChange.isLiveDeployed ? 'DÉPLOYÉ' : 'HORS PRODUCTION (proposition)'}
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-white mt-1">{selectedChange.title}</h3>
                    <p className="text-sm text-white/70 mt-1">{selectedChange.reason}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAnalyze(selectedChange)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-500/20 border border-indigo-400/40 text-xs font-bold text-indigo-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Analyser & Préparer patch
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRunRealTests(selectedChange)}
                      className="px-3.5 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-xs font-bold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" /> Lancer tests réels
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRollbackChange(selectedChange)}
                      className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs font-bold text-amber-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Rollback
                    </button>
                  </div>
                </div>

                {/* 11-state lifecycle visualizer */}
                <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5 text-[10px]">
                  {LIFECYCLE_ORDER.map((st, idx) => {
                    const currentIdx = LIFECYCLE_ORDER.indexOf(selectedChange.status);
                    const isCurrent = selectedChange.status === st;
                    const isDone = currentIdx > idx;
                    return (
                      <div
                        key={st}
                        className={`p-2 rounded-xl border text-center font-mono leading-tight ${
                          isCurrent
                            ? 'bg-cyan-500/25 border-cyan-400 text-white font-bold'
                            : isDone
                            ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                            : 'bg-white/5 border-white/10 text-white/40'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </div>
                    );
                  })}
                </div>

                {/* Diff viewer */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-white/80">Fichiers concernés & Diff proposé</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedChange.affectedFiles.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => { setSubTab('repo'); openFile(f); }}
                        className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/15 font-mono text-[11px] text-cyan-300 hover:border-cyan-400 cursor-pointer"
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <pre className="p-4 rounded-2xl bg-[#070B14] border border-white/10 text-xs font-mono overflow-x-auto max-h-64 leading-relaxed">
                    {(selectedChange.patchDiff || 'Aucun diff généré pour le moment. Lancez « Analyser & Préparer patch ».').split('\n').map((line, i) => {
                      const cls = line.startsWith('+')
                        ? 'text-emerald-300'
                        : line.startsWith('-')
                        ? 'text-rose-300'
                        : line.startsWith('@@')
                        ? 'text-purple-300'
                        : 'text-white/75';
                      return <div key={i} className={cls}>{line || ' '}</div>;
                    })}
                  </pre>
                </div>

                {/* History */}
                {selectedChange.statusHistory?.length > 0 && (
                  <div className="pt-3 border-t border-white/10 space-y-1.5">
                    <div className="text-xs font-bold text-white/70">Traçabilité complète</div>
                    <div className="space-y-1 max-h-36 overflow-y-auto text-[11px]">
                      {selectedChange.statusHistory.map((h, i) => (
                        <div key={i} className="flex flex-wrap gap-2 text-white/60">
                          <span className="font-mono text-cyan-300">{h.status}</span>
                          <span>— {h.note}</span>
                          <span className="text-white/35">({h.actorEmail}, {new Date(h.at).toLocaleString('fr-FR')})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: FOUNDER APPROVAL (ALL 7 MANDATORY FIELDS) */}
      {subTab === 'approval' && (
        <div className="space-y-4">
          {awaitingApproval.length === 0 ? (
            <div className="bg-[#0E1624] border border-white/10 rounded-3xl p-10 text-center text-sm text-white/55">
              Aucune modification technique en attente de validation fondateur.
            </div>
          ) : (
            awaitingApproval.map((chg) => (
              <div key={chg.id} className="bg-[#0E1624] border-2 border-fuchsia-400/35 rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-fuchsia-300">{chg.changeCode}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200">
                        {chg.status}
                      </span>
                      <span className="text-xs text-white/55">Risque : {chg.riskLevel.toUpperCase()}</span>
                    </div>
                    <h3 className="text-xl font-black text-white mt-1">{chg.title}</h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-1">
                    <div className="font-bold text-white/90">1. Raison de la modification</div>
                    <p className="text-white/70">{chg.reason}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-1">
                    <div className="font-bold text-white/90">2. Fichiers concernés</div>
                    <div className="flex flex-wrap gap-1.5">{chg.affectedFiles.map((f) => <span key={f} className="px-2 py-0.5 rounded bg-white/10 font-mono text-cyan-300">{f}</span>)}</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-1 md:col-span-2">
                    <div className="font-bold text-white/90">3. Changements réalisés</div>
                    <p className="text-white/70 mb-2">{chg.patchSummary}</p>
                    <pre className="p-3 rounded-xl bg-black/50 font-mono text-[11px] overflow-x-auto max-h-40 text-white/80">{chg.patchDiff || '(Aucun diff)'}</pre>
                  </div>
                  <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-1">
                    <div className="font-bold text-amber-300">4. Risques identifiés</div>
                    <ul className="list-disc pl-4 text-white/70 space-y-0.5">
                      {(chg.identifiedRisks?.length ? chg.identifiedRisks : ['Aucun risque critique signalé']).map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                  <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-1">
                    <div className="font-bold text-emerald-300">5. Résultats des tests</div>
                    {chg.testResults?.length ? chg.testResults.map((tr, i) => (
                      <div key={i} className={tr.passed ? 'text-emerald-200' : 'text-rose-200'}>
                        {tr.passed ? 'OK' : 'ÉCHEC'} · {tr.name} ({tr.durationMs} ms)
                      </div>
                    )) : <div className="text-white/45">Tests non encore exécutés</div>}
                  </div>
                  <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-1">
                    <div className="font-bold text-rose-300">6. Éventuelles erreurs</div>
                    {chg.errors?.length ? chg.errors.map((e, i) => <div key={i} className="text-rose-200">{e}</div>) : <div className="text-white/60">Aucune erreur détectée.</div>}
                  </div>
                  <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-1">
                    <div className="font-bold text-sky-300">7. Plan de retour arrière (Rollback)</div>
                    <p className="text-white/70">{chg.rollbackPlan}</p>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <input
                    value={founderComment}
                    onChange={(e) => setFounderComment(e.target.value)}
                    placeholder="Commentaire du fondateur (requis en cas de refus ou correction)..."
                    className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={busy || !isFounder}
                      onClick={() => handleFounderDecision(chg, 'accepted')}
                      className="px-5 py-2.5 rounded-2xl bg-emerald-600 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Accepter (STAGING)
                    </button>
                    <button
                      type="button"
                      disabled={busy || !isFounder}
                      onClick={() => handleFounderDecision(chg, 'revision_requested')}
                      className="px-5 py-2.5 rounded-2xl bg-amber-600/80 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                    >
                      <MessageSquareWarning className="w-4 h-4" /> Demander une correction
                    </button>
                    <button
                      type="button"
                      disabled={busy || !isFounder}
                      onClick={() => handleFounderDecision(chg, 'rejected')}
                      className="px-5 py-2.5 rounded-2xl bg-rose-600/85 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" /> Refuser
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SUBTAB 3: REAL REPO, ARCHITECTURE & FILE VIEWER */}
      {subTab === 'repo' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="bg-[#0E1624] border border-white/10 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FolderGit2 className="w-5 h-5 text-cyan-300" /> Fichiers du projet
              </h3>
              <button type="button" onClick={loadRepo} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer">
                <RefreshCw className={`w-4 h-4 text-white ${repoLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            {repoError && <div className="text-xs text-rose-300">{repoError}</div>}
            <input
              value={fileSearch}
              onChange={(e) => setFileSearch(e.target.value)}
              placeholder="Filtrer un fichier (ex. Admin, rules, server)..."
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
            />
            <div className="max-h-96 overflow-y-auto space-y-1">
              {filteredFiles.map((f) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => openFile(f.path)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition cursor-pointer ${
                    selectedFilePath === f.path ? 'bg-cyan-500/20 text-white' : 'text-white/70 hover:bg-white/5'
                  }`}
                >
                  <span className="font-mono truncate flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    {f.path}
                  </span>
                  <span className="text-[10px] text-white/40 ml-2 shrink-0">{f.lines} L</span>
                </button>
              ))}
            </div>
          </div>

          <div className="xl:col-span-2 space-y-4">
            <div className="bg-[#0E1624] border border-white/10 rounded-3xl p-5 space-y-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-300" /> Architecture technique
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {repo?.architecture.map((layer) => (
                  <div key={layer.layer} className="p-3 rounded-2xl bg-black/30 border border-white/10 space-y-1">
                    <div className="font-bold text-white">{layer.layer}</div>
                    <div className="font-mono text-cyan-300 text-[11px]">{layer.entry}</div>
                    <p className="text-white/60">{layer.role}</p>
                  </div>
                ))}
              </div>
              {repo?.git.available && repo.git.commits.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-1.5">
                  <div className="text-xs font-bold text-white/75 flex items-center gap-1.5">
                    <GitCommit className="w-4 h-4 text-cyan-300" /> Derniers commits ({repo.git.branch})
                  </div>
                  {repo.git.commits.slice(0, 5).map((cm) => (
                    <div key={cm.hash} className="text-xs text-white/70 flex gap-2">
                      <span className="font-mono text-cyan-300">{cm.hash}</span>
                      <span className="text-white/40">{cm.date}</span>
                      <span className="truncate">{cm.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {fileContent && (
              <div className="bg-[#070B14] border border-white/10 rounded-3xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-cyan-300">{fileContent.path}</span>
                  <span className="text-white/50">
                    {fileContent.totalLines} lignes {fileContent.truncated ? '(aperçu 600 premières)' : ''} · Lecture seule
                  </span>
                </div>
                <pre className="text-[11px] font-mono text-white/80 overflow-x-auto max-h-96 leading-relaxed">
                  {fileContent.content}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 4: REAL TESTS & DEV RELEASES */}
      {subTab === 'tests' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-[#0E1624] border border-white/10 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Terminal className="w-5 h-5 text-cyan-300" /> Suite de tests réelle
              </h3>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRunRealTests()}
                className="px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" /> Exécuter maintenant
              </button>
            </div>
            {lastTestAt && (
              <div className="text-[11px] text-white/50">Dernière exécution : {new Date(lastTestAt).toLocaleString('fr-FR')}</div>
            )}
            <div className="space-y-3">
              {testResults.length === 0 ? (
                <div className="text-xs text-white/45 py-8 text-center">
                  Cliquez sur « Exécuter maintenant » pour lancer <code className="text-cyan-300">tsc --noEmit</code> et{' '}
                  <code className="text-cyan-300">eslint firestore.rules</code> sur le serveur.
                </div>
              ) : (
                testResults.map((tr, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-2xl border space-y-2 ${
                      tr.passed ? 'bg-emerald-500/10 border-emerald-400/35' : 'bg-rose-500/10 border-rose-400/35'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className={tr.passed ? 'text-emerald-200' : 'text-rose-200'}>
                        {tr.passed ? 'PASS' : 'FAIL'} · {tr.name}
                      </span>
                      <span className="font-mono text-white/55">exit {tr.exitCode} · {tr.durationMs} ms</span>
                    </div>
                    <div className="text-[11px] font-mono text-white/50">{tr.command}</div>
                    <pre className="text-[11px] font-mono text-white/80 whitespace-pre-wrap max-h-40 overflow-y-auto">
                      {tr.outputPreview}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-[#0E1624] border border-white/10 rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-cyan-300" /> `SONORA_RELEASE_MANAGER` (Development Engine)
            </h3>
            <p className="text-xs text-white/55">
              Les releases techniques sont versionnées séparément des releases de configuration du Control Engine.
            </p>
            <div className="space-y-2">
              {devReleases.length === 0 ? (
                <div className="text-xs text-white/45 py-8 text-center">Aucune release technique enregistrée.</div>
              ) : (
                devReleases.map((rel) => (
                  <div key={rel.id} className="p-3 rounded-2xl bg-black/30 border border-white/10 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-cyan-300">{rel.releaseTag}</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] text-white/80">
                        {rel.status} · {rel.isLiveInProduction ? 'LIVE' : 'STAGED'}
                      </span>
                    </div>
                    <div className="font-semibold text-white">{rel.title}</div>
                    <div className="text-white/55">{rel.notes || rel.summary}</div>
                  </div>
                ))
              )}
            </div>
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/25 text-[11px] text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              Pour déployer réellement une évolution de code en production après approbation fondateur, utilisez les boutons GitHub & Publier du workspace.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
