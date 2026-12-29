import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  GitBranch,
  History,
  Layers,
  Lock,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  SlidersHorizontal,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Type,
  AlertTriangle,
  Rocket,
  Coins,
  Menu as MenuIcon,
  Image as ImageIcon,
} from 'lucide-react';
import {
  AdminRolePreset,
  ControlEngineRolePermission,
  ControlEngineSnapshot,
  ControlEngineVersionRecord,
  ControlEngineVersionStatus,
  SonoraReleaseRecord,
} from '../types';

interface AdminControlEnginePanelProps {
  actorEmail: string;
  adminRolePreset?: AdminRolePreset;
  isFounder: boolean;
  liveSnapshot: ControlEngineSnapshot;
  versions: ControlEngineVersionRecord[];
  releases: SonoraReleaseRecord[];
  activeVersionId?: string;
  activeVersionNumber?: number;
  onRefreshLive: () => void;
  onSaveDraft: (label: string, summary: string, snapshot: ControlEngineSnapshot, changedSections: string[]) => Promise<ControlEngineVersionRecord>;
  onMarkPreviewed: (versionId: string) => Promise<void>;
  onValidateVersion: (versionId: string, passed: boolean, errors: string[], changedSections: string[]) => Promise<void>;
  onPublishVersion: (version: ControlEngineVersionRecord) => Promise<void>;
  onRejectVersion: (versionId: string, reason: string) => Promise<void>;
  onRollbackToVersion: (version: ControlEngineVersionRecord) => Promise<void>;
}

type ControlSection =
  | 'identity'
  | 'colors'
  | 'texts'
  | 'menus'
  | 'pricing'
  | 'flags'
  | 'display'
  | 'permissions'
  | 'history';

const STATUS_BADGE: Record<ControlEngineVersionStatus, { label: string; cls: string }> = {
  DRAFT: { label: 'Brouillon', cls: 'bg-white/10 text-white/80 border-white/20' },
  PREVIEWED: { label: 'Prévisualisé', cls: 'bg-sky-500/15 text-sky-200 border-sky-400/30' },
  VALIDATED: { label: 'Validé', cls: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30' },
  PUBLISHED: { label: 'Publié (LIVE)', cls: 'bg-[#A855F7]/20 text-[#E9D5FF] border-[#A855F7]/45' },
  ROLLED_BACK: { label: 'Restauré (Rollback)', cls: 'bg-amber-500/15 text-amber-200 border-amber-400/30' },
  REJECTED: { label: 'Refusé', cls: 'bg-rose-500/15 text-rose-200 border-rose-400/30' },
};

const ROLE_LABELS: Record<'super_admin' | 'finance_agent' | 'support_moderator', string> = {
  super_admin: 'Fondateur / Super Admin',
  finance_agent: 'Agent Finances',
  support_moderator: 'Modérateur Support',
};

const PERMISSION_KEYS: Array<{ key: keyof ControlEngineRolePermission; label: string }> = [
  { key: 'canEditBranding', label: 'Logos, bannières & couleurs' },
  { key: 'canEditPricing', label: 'Tarifs, devises & offres' },
  { key: 'canEditAdsAndEvents', label: 'Publicités & événements' },
  { key: 'canEditMenusAndFlags', label: 'Menus & fonctionnalités' },
  { key: 'canValidateControl', label: 'Valider Control Engine' },
  { key: 'canPublishControl', label: 'Publier en production' },
  { key: 'canRollbackControl', label: 'Rollback vers version antérieure' },
  { key: 'canProposeDevChange', label: 'Proposer un patch technique' },
  { key: 'canApproveDevChange', label: 'Approuver le code (Fondateur)' },
];

export const AdminControlEnginePanel: React.FC<AdminControlEnginePanelProps> = ({
  actorEmail,
  adminRolePreset = 'super_admin',
  isFounder,
  liveSnapshot,
  versions,
  releases,
  activeVersionId,
  activeVersionNumber,
  onRefreshLive,
  onSaveDraft,
  onMarkPreviewed,
  onValidateVersion,
  onPublishVersion,
  onRejectVersion,
  onRollbackToVersion,
}) => {
  const [section, setSection] = useState<ControlSection>('identity');
  const [draft, setDraft] = useState<ControlEngineSnapshot>(liveSnapshot);
  const [versionLabel, setVersionLabel] = useState('');
  const [versionSummary, setVersionSummary] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);

  const rolePerm = liveSnapshot.permissions[adminRolePreset] || liveSnapshot.permissions.super_admin;
  const canEdit = isFounder || rolePerm.canEditBranding || rolePerm.canEditPricing || rolePerm.canEditMenusAndFlags;
  const canValidate = isFounder || rolePerm.canValidateControl;
  const canPublish = isFounder || rolePerm.canPublishControl;
  const canRollback = isFounder || rolePerm.canRollbackControl;

  const selectedVersion = useMemo(
    () => versions.find((v) => v.id === selectedVersionId) || versions[0] || null,
    [versions, selectedVersionId]
  );

  const controlReleases = useMemo(
    () => releases.filter((r) => r.engineType === 'control'),
    [releases]
  );

  const localDiffSections = useMemo(() => {
    const diffs: string[] = [];
    const groups: Array<{ label: string; keys: Array<keyof ControlEngineSnapshot> }> = [
      { label: 'Logos & Identité', keys: ['brandName', 'tagline', 'logoDataUrl', 'logoBgColor', 'logoIconColor', 'logoShape', 'logoIcon', 'heroBannerDataUrl'] },
      { label: 'Couleurs', keys: ['colors'] },
      { label: 'Textes', keys: ['heroKicker', 'heroHeadline', 'heroSubtitle', 'heroCtaLabel', 'supportNote'] },
      { label: 'Menus & Catégories', keys: ['menus', 'featuredCategories'] },
      { label: 'Tarifs & Devise', keys: ['currencyName', 'currencySymbol', 'minTrackPrice', 'maxTrackPrice', 'processingFeePct'] },
      { label: 'Permissions', keys: ['permissions'] },
      { label: 'Fonctionnalités', keys: ['featureFlags'] },
      { label: 'Paramètres d’affichage', keys: ['displaySettings'] },
    ];
    for (const g of groups) {
      if (g.keys.some((k) => JSON.stringify(draft[k]) !== JSON.stringify(liveSnapshot[k]))) {
        diffs.push(g.label);
      }
    }
    return diffs;
  }, [draft, liveSnapshot]);

  const handleGet = () => {
    onRefreshLive();
    setDraft(liveSnapshot);
    setValidationErrors([]);
    setValidationWarnings([]);
    setFeedback({ kind: 'ok', text: 'GET exécuté : configuration publique en direct rechargée dans l’éditeur.' });
  };

  const handlePatch = async () => {
    if (!canEdit) {
      setFeedback({ kind: 'err', text: 'Autorisation insuffisante pour enregistrer une version.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const label = versionLabel.trim() || `Mise à jour ${localDiffSections.join(', ') || 'paramètres'}`;
      const summary =
        versionSummary.trim() ||
        `Modification de ${localDiffSections.length} section(s) : ${localDiffSections.join(', ') || 'ajustement de configuration'}.`;
      const created = await onSaveDraft(label, summary, draft, localDiffSections);
      setSelectedVersionId(created.id);
      setVersionLabel('');
      setVersionSummary('');
      setFeedback({
        kind: 'ok',
        text: `PATCH enregistré : version v${created.versionNumber} créée en brouillon (non publiée publiquement).`,
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur lors de l’enregistrement.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = async () => {
    setPreviewOpen(true);
    if (selectedVersion && selectedVersion.status === 'DRAFT') {
      try {
        await onMarkPreviewed(selectedVersion.id);
      } catch {
        // non-blocking preview marker
      }
    }
  };

  const handleValidate = async (targetVersion?: ControlEngineVersionRecord) => {
    if (!canValidate) {
      setFeedback({ kind: 'err', text: 'Votre rôle ne dispose pas de l’autorisation de validation.' });
      return;
    }
    const ver = targetVersion || selectedVersion;
    if (!ver) {
      setFeedback({ kind: 'err', text: 'Enregistrez d’abord un brouillon (PATCH) avant de valider.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    setValidationErrors([]);
    setValidationWarnings([]);
    try {
      const resp = await fetch('/api/control-engine/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: ver.snapshot, current: liveSnapshot }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Échec de validation serveur.');
      const errs = Array.isArray(data.errors) ? data.errors : [];
      const warns = Array.isArray(data.warnings) ? data.warnings : [];
      const changed = Array.isArray(data.changedSections) ? data.changedSections : ver.changedSections;
      setValidationErrors(errs);
      setValidationWarnings(warns);
      await onValidateVersion(ver.id, data.ok === true, errs, changed);
      setFeedback({
        kind: data.ok ? 'ok' : 'err',
        text: data.ok
          ? `VALIDATE réussi : v${ver.versionNumber} est prête à être publiée.`
          : `VALIDATE bloqué : ${errs.length} erreur(s) détectée(s).`,
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur de validation.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async (ver: ControlEngineVersionRecord) => {
    if (!canPublish) {
      setFeedback({ kind: 'err', text: 'Seul un administrateur autorisé ou le fondateur peut publier.' });
      return;
    }
    if (ver.status !== 'VALIDATED') {
      setFeedback({ kind: 'err', text: 'Une modification non validée ne peut pas remplacer la configuration publique.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onPublishVersion(ver);
      setDraft(ver.snapshot);
      setFeedback({
        kind: 'ok',
        text: `PUBLISH réussi : v${ver.versionNumber} est maintenant EN DIRECT dans Firestore (appConfig & SONORA_RELEASE_MANAGER).`,
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur lors de la publication.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async (ver: ControlEngineVersionRecord) => {
    if (!canRollback) {
      setFeedback({ kind: 'err', text: 'Votre rôle ne dispose pas de l’autorisation de rollback.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onRollbackToVersion(ver);
      setDraft(ver.snapshot);
      setFeedback({
        kind: 'ok',
        text: `ROLLBACK réussi : configuration restaurée depuis v${ver.versionNumber} et publiée en direct.`,
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur lors du rollback.' });
    } finally {
      setBusy(false);
    }
  };

  const handleImagePick = (file: File | undefined, target: 'logoDataUrl' | 'heroBannerDataUrl') => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        const maxW = target === 'logoDataUrl' ? 240 : 960;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', target === 'logoDataUrl' ? 0.8 : 0.72);
        setDraft((prev) => ({ ...prev, [target]: compressed }));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const toggleMenu = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      menus: prev.menus.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)),
    }));
  };

  const updateMenuLabel = (id: string, label: string) => {
    setDraft((prev) => ({
      ...prev,
      menus: prev.menus.map((m) => (m.id === id ? { ...m, label } : m)),
    }));
  };

  const addCategory = () => {
    const clean = newCategory.trim();
    if (!clean || draft.featuredCategories.includes(clean)) return;
    setDraft((prev) => ({ ...prev, featuredCategories: [...prev.featuredCategories, clean].slice(0, 24) }));
    setNewCategory('');
  };

  const updatePermission = (
    role: 'super_admin' | 'finance_agent' | 'support_moderator',
    key: keyof ControlEngineRolePermission
  ) => {
    setDraft((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [role]: {
          ...prev.permissions[role],
          [key]: !prev.permissions[role][key],
        },
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Strict Separation Banner */}
      <div className="bg-gradient-to-br from-[#1C1238] via-[#140D2A] to-[#0E091E] border-2 border-[#A855F7]/40 rounded-3xl p-6 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-[#A855F7]/20 border border-[#A855F7]/50 text-[#E9D5FF]">
                SONORA_CONTROL_ENGINE
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/75">
                SON-ENGINE-004 · Sans modification du code source
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                Active : v{activeVersionNumber || 1} ({activeVersionId ? activeVersionId.slice(0, 12) : 'live'})
              </span>
            </div>
            <h2 className="text-2xl font-black text-white">Centre de contrôle & configuration versionnée</h2>
            <p className="text-sm text-white/70">
              Gérez les logos, photographies, bannières, couleurs, textes, menus, catégories, catalogues, tarifs,
              permissions configurables, fonctionnalités et paramètres d’affichage (incl. vidéos/images pub à l’écran).
              <strong className="text-white"> Séparation stricte :</strong> ce moteur ne modifie jamais le code source.
              Les changements non validés ne remplacent jamais la configuration publique.
            </p>
          </div>
          <div className="text-right text-xs text-white/60 space-y-1">
            <div>Connecté : <span className="text-white font-semibold">{actorEmail}</span></div>
            <div>Rôle : <span className="text-[#E9D5FF] font-semibold">{ROLE_LABELS[adminRolePreset]}</span></div>
            <div>Diffs en cours : <span className="text-amber-300 font-semibold">{localDiffSections.length} section(s)</span></div>
          </div>
        </div>

        {/* 5 Real Operations Bar */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button type="button" onClick={handleGet} className="btn-studio">
            <RefreshCw className="w-4 h-4 text-sky-300" />
            GET · Recharger Live
          </button>
          <button type="button" onClick={handlePatch} disabled={busy || !canEdit} className="btn-studio border-[#A855F7]/50">
            <Save className="w-4 h-4 text-[#C084FC]" />
            PATCH · Enregistrer brouillon
          </button>
          <button type="button" onClick={handlePreview} className="btn-studio">
            <Eye className="w-4 h-4 text-cyan-300" />
            Prévisualiser
          </button>
          <button
            type="button"
            onClick={() => handleValidate()}
            disabled={busy || !selectedVersion || !canValidate}
            className="btn-studio border-emerald-400/40"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            VALIDATE
          </button>
          <button
            type="button"
            onClick={() => selectedVersion && handlePublish(selectedVersion)}
            disabled={busy || !selectedVersion || selectedVersion.status !== 'VALIDATED' || !canPublish}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white text-sm font-bold flex items-center gap-2 disabled:opacity-40 hover:brightness-110 transition cursor-pointer"
          >
            <Rocket className="w-4 h-4" />
            PUBLISH EN DIRECT
          </button>
          <button
            type="button"
            onClick={() => {
              const prevPub = versions.find((v) => v.status === 'PUBLISHED' && v.id !== activeVersionId) || versions[0];
              if (prevPub) handleRollback(prevPub);
            }}
            disabled={busy || versions.length === 0 || !canRollback}
            className="btn-studio border-amber-400/40"
          >
            <RotateCcw className="w-4 h-4 text-amber-300" />
            ROLLBACK
          </button>
        </div>

        {/* 7-step Controlled Workflow */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[11px]">
          {[
            '1. Modification',
            '2. Nouvelle version',
            '3. Prévisualisation',
            '4. Validation',
            '5. Publication',
            '6. Historique',
            '7. Rollback',
          ].map((stepLabel, idx) => {
            const done =
              (idx === 0 && localDiffSections.length > 0) ||
              (idx === 1 && Boolean(selectedVersion)) ||
              (idx === 2 && (previewOpen || selectedVersion?.status === 'PREVIEWED' || selectedVersion?.status === 'VALIDATED' || selectedVersion?.status === 'PUBLISHED')) ||
              (idx === 3 && (selectedVersion?.status === 'VALIDATED' || selectedVersion?.status === 'PUBLISHED')) ||
              (idx === 4 && selectedVersion?.status === 'PUBLISHED') ||
              (idx === 5 && versions.length > 0) ||
              (idx === 6 && versions.some((v) => v.status === 'ROLLED_BACK'));
            return (
              <div
                key={stepLabel}
                className={`px-2.5 py-2 rounded-xl border font-medium text-center ${
                  done
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                    : 'bg-white/5 border-white/10 text-white/55'
                }`}
              >
                {stepLabel}
              </div>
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

        {(validationErrors.length > 0 || validationWarnings.length > 0) && (
          <div className="mt-3 space-y-2">
            {validationErrors.map((err, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-rose-200 bg-rose-500/10 border border-rose-400/30 px-3 py-2 rounded-xl">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {err}
              </div>
            ))}
            {validationWarnings.map((w, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/30 px-3 py-2 rounded-xl">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {w}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'identity', label: 'Logos & Bannières', icon: ImageIcon },
            { id: 'colors', label: 'Couleurs', icon: Palette },
            { id: 'texts', label: 'Textes', icon: Type },
            { id: 'menus', label: 'Menus & Catégories', icon: MenuIcon },
            { id: 'pricing', label: 'Tarifs & Offres', icon: Coins },
            { id: 'flags', label: 'Fonctionnalités', icon: Sparkles },
            { id: 'display', label: 'Affichage & Pubs écran', icon: SlidersHorizontal },
            { id: 'permissions', label: 'Permissions', icon: Shield },
            { id: 'history', label: `Historique & Releases (${versions.length})`, icon: History },
          ] as Array<{ id: ControlSection; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                active
                  ? 'bg-[#A855F7]/25 border-[#A855F7] text-white'
                  : 'bg-[#140E26] border-white/10 text-white/70 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Main workspace grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-[#120D22] border border-white/10 rounded-3xl p-6 space-y-5">
          {/* Version note input */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4 border-b border-white/10">
            <input
              type="text"
              value={versionLabel}
              onChange={(e) => setVersionLabel(e.target.value)}
              placeholder="Nom de la nouvelle version (ex. Campagne Festival 2026)"
              className="px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#A855F7]"
            />
            <input
              type="text"
              value={versionSummary}
              onChange={(e) => setVersionSummary(e.target.value)}
              placeholder="Résumé des changements pour validation"
              className="px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#A855F7]"
            />
          </div>

          {section === 'identity' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[#C084FC]" /> Logos, photographies & bannières
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1 text-xs text-white/70">
                  Nom de marque
                  <input
                    value={draft.brandName}
                    onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Signature / Tagline
                  <input
                    value={draft.tagline}
                    onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Forme du logo
                  <select
                    value={draft.logoShape}
                    onChange={(e) => setDraft({ ...draft, logoShape: e.target.value as ControlEngineSnapshot['logoShape'] })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white text-sm"
                  >
                    <option value="rounded">Arrondi</option>
                    <option value="circle">Cercle</option>
                    <option value="diamond">Diamant</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Icône du logo
                  <select
                    value={draft.logoIcon}
                    onChange={(e) => setDraft({ ...draft, logoIcon: e.target.value as ControlEngineSnapshot['logoIcon'] })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white text-sm"
                  >
                    <option value="music">Musique</option>
                    <option value="disc">Vinyle</option>
                    <option value="radio">Radio</option>
                    <option value="sparkles">Étoiles</option>
                    <option value="zap">Éclair</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-2">
                  <div className="text-xs font-semibold text-white/80">Logo personnalisé</div>
                  {draft.logoDataUrl && (
                    <img src={draft.logoDataUrl} alt="Logo" className="w-16 h-16 rounded-2xl object-cover border border-white/20" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImagePick(e.target.files?.[0], 'logoDataUrl')}
                    className="text-xs text-white/70"
                  />
                </div>
                <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-2">
                  <div className="text-xs font-semibold text-white/80">Bannière principale</div>
                  {draft.heroBannerDataUrl && (
                    <img src={draft.heroBannerDataUrl} alt="Bannière" className="w-full h-24 rounded-xl object-cover border border-white/20" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImagePick(e.target.files?.[0], 'heroBannerDataUrl')}
                    className="text-xs text-white/70"
                  />
                </div>
              </div>
            </div>
          )}

          {section === 'colors' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Palette className="w-5 h-5 text-[#C084FC]" /> Palette de couleurs (`SONORA_DESIGN_SYSTEM`)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(
                  [
                    { key: 'primaryColor', label: 'Couleur principale' },
                    { key: 'secondaryColor', label: 'Couleur secondaire' },
                    { key: 'accentColor', label: 'Accent' },
                    { key: 'surfaceBgColor', label: 'Fond de surface' },
                    { key: 'textColor', label: 'Texte principal' },
                  ] as const
                ).map(({ key, label }) => (
                  <div key={key} className="p-3 rounded-2xl bg-black/30 border border-white/10 space-y-2">
                    <div className="text-xs text-white/70">{label}</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={draft.colors[key]}
                        onChange={(e) => setDraft({ ...draft, colors: { ...draft.colors, [key]: e.target.value } })}
                        className="w-10 h-10 rounded-lg border border-white/20 bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        value={draft.colors[key]}
                        onChange={(e) => setDraft({ ...draft, colors: { ...draft.colors, [key]: e.target.value } })}
                        className="flex-1 px-2.5 py-2 rounded-lg bg-black/40 border border-white/15 text-xs text-white font-mono"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'texts' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Type className="w-5 h-5 text-[#C084FC]" /> Textes officiels de la plateforme
              </h3>
              <div className="space-y-3">
                <input
                  value={draft.heroKicker}
                  onChange={(e) => setDraft({ ...draft, heroKicker: e.target.value })}
                  placeholder="Sur-titre (kicker)"
                  className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                />
                <input
                  value={draft.heroHeadline}
                  onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                  placeholder="Titre principal"
                  className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                />
                <textarea
                  rows={3}
                  value={draft.heroSubtitle}
                  onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                  placeholder="Sous-titre"
                  className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={draft.heroCtaLabel}
                    onChange={(e) => setDraft({ ...draft, heroCtaLabel: e.target.value })}
                    placeholder="Libellé du bouton principal"
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                  <input
                    value={draft.supportNote}
                    onChange={(e) => setDraft({ ...draft, supportNote: e.target.value })}
                    placeholder="Note d’assistance / paiement"
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {section === 'menus' && (
            <div className="space-y-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <MenuIcon className="w-5 h-5 text-[#C084FC]" /> Menus, catégories & catalogues ({draft.activeCatalogCount} actifs)
              </h3>
              <div className="space-y-2">
                {draft.menus.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-2xl bg-black/30 border border-white/10">
                    <button
                      type="button"
                      onClick={() => toggleMenu(m.id)}
                      className="text-white cursor-pointer"
                      aria-label={`Basculer ${m.label}`}
                    >
                      {m.enabled ? <ToggleRight className="w-6 h-6 text-emerald-400" /> : <ToggleLeft className="w-6 h-6 text-white/30" />}
                    </button>
                    <input
                      value={m.label}
                      onChange={(e) => updateMenuLabel(m.id, e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
                    />
                    <span className="text-[11px] font-mono text-white/40">{m.id}</span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-white/10 space-y-3">
                <div className="text-xs font-semibold text-white/70">Catégories mises en avant</div>
                <div className="flex flex-wrap gap-2">
                  {draft.featuredCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, featuredCategories: prev.featuredCategories.filter((c) => c !== cat) }))}
                      className="px-3 py-1.5 rounded-full bg-[#A855F7]/20 border border-[#A855F7]/40 text-xs text-white hover:bg-rose-500/25 transition cursor-pointer"
                      title="Cliquer pour retirer"
                    >
                      {cat} ×
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="Nouvelle catégorie (ex. Coupé-Décalé)"
                    className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                  <button type="button" onClick={addCategory} className="btn-studio">Ajouter</button>
                </div>
              </div>
            </div>
          )}

          {section === 'pricing' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Coins className="w-5 h-5 text-[#C084FC]" /> Tarifs, devise & offres ({draft.activePlanCount} offres actives)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <label className="space-y-1 text-xs text-white/70">
                  Nom de la devise
                  <input
                    value={draft.currencyName}
                    onChange={(e) => setDraft({ ...draft, currencyName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Symbole
                  <input
                    value={draft.currencySymbol}
                    onChange={(e) => setDraft({ ...draft, currencySymbol: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Frais traitement (%)
                  <input
                    type="number"
                    value={draft.processingFeePct}
                    onChange={(e) => setDraft({ ...draft, processingFeePct: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Prix minimum titre
                  <input
                    type="number"
                    value={draft.minTrackPrice}
                    onChange={(e) => setDraft({ ...draft, minTrackPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Prix maximum titre
                  <input
                    type="number"
                    value={draft.maxTrackPrice}
                    onChange={(e) => setDraft({ ...draft, maxTrackPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </label>
              </div>
            </div>
          )}

          {section === 'flags' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#C084FC]" /> Fonctionnalités activables / désactivables
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(
                  [
                    { key: 'promoLaunchScreenEnabled', label: 'Écran pub au lancement (vidéo / image)' },
                    { key: 'videoAdsEnabled', label: 'Publicités vidéo' },
                    { key: 'imageAdsEnabled', label: 'Publicités photo / image' },
                    { key: 'messagingEnabled', label: 'Messagerie privée & support' },
                    { key: 'artistStudioEnabled', label: 'Espace publication artistes' },
                    { key: 'liveShowsEnabled', label: 'Émissions Sonora Live' },
                    { key: 'awardsEnabled', label: 'Trophées & concours' },
                    { key: 'subscriptionsEnabled', label: 'Offres & abonnements' },
                    { key: 'offlinePwaBannerEnabled', label: 'Bannière installation PWA' },
                  ] as const
                ).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        featureFlags: { ...prev.featureFlags, [key]: !prev.featureFlags[key] },
                      }))
                    }
                    className="flex items-center justify-between px-4 py-3 rounded-2xl bg-black/30 border border-white/10 text-left hover:border-[#A855F7]/50 transition cursor-pointer"
                  >
                    <span className="text-sm text-white">{label}</span>
                    {draft.featureFlags[key] ? (
                      <ToggleRight className="w-6 h-6 text-emerald-400 shrink-0" />
                    ) : (
                      <ToggleLeft className="w-6 h-6 text-white/30 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'display' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-[#C084FC]" /> Paramètres d’affichage & publicités écran
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1 text-xs text-white/70">
                  Passer pub vidéo après (s)
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={draft.displaySettings.promoLaunchSkipAfterSec}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        displaySettings: { ...draft.displaySettings, promoLaunchSkipAfterSec: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Durée pub photo (s)
                  <input
                    type="number"
                    min={2}
                    max={60}
                    value={draft.displaySettings.promoImageDurationSec}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        displaySettings: { ...draft.displaySettings, promoImageDurationSec: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </label>
                <label className="space-y-1 text-xs text-white/70">
                  Contenus mis en avant
                  <input
                    type="number"
                    min={2}
                    max={24}
                    value={draft.displaySettings.homeFeaturedLimit}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        displaySettings: { ...draft.displaySettings, homeFeaturedLimit: Number(e.target.value) },
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    { key: 'dailyChartRefreshEnabled', label: 'Classements quotidiens auto' },
                    { key: 'compactMobileCards', label: 'Cartes mobiles compactes' },
                    { key: 'showSponsorBadgeOnAds', label: 'Badge Sponsor visible' },
                  ] as const
                ).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        displaySettings: { ...prev.displaySettings, [key]: !prev.displaySettings[key] },
                      }))
                    }
                    className="flex items-center justify-between px-4 py-3 rounded-2xl bg-black/30 border border-white/10 text-left cursor-pointer"
                  >
                    <span className="text-xs text-white">{label}</span>
                    {draft.displaySettings[key] ? (
                      <ToggleRight className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <ToggleLeft className="w-5 h-5 text-white/30" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'permissions' && (
            <div className="space-y-4 overflow-x-auto">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#C084FC]" /> Matrice `SONORA_PERMISSION_ENGINE`
              </h3>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-white/60">
                    <th className="py-2 pr-4">Permission</th>
                    <th className="py-2 px-3 text-center">Super Admin</th>
                    <th className="py-2 px-3 text-center">Agent Finances</th>
                    <th className="py-2 px-3 text-center">Modérateur Support</th>
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_KEYS.map((pk) => (
                    <tr key={pk.key} className="border-b border-white/5">
                      <td className="py-2.5 pr-4 text-white/85">{pk.label}</td>
                      {(['super_admin', 'finance_agent', 'support_moderator'] as const).map((role) => (
                        <td key={role} className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            disabled={!isFounder && role === 'super_admin'}
                            onClick={() => updatePermission(role, pk.key)}
                            className="inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                          >
                            {draft.permissions[role][pk.key] ? (
                              <Lock className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <span className="w-4 h-4 rounded border border-white/25 inline-block" />
                            )}
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {section === 'history' && (
            <div className="space-y-5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-[#C084FC]" /> Versions Control Engine & Releases séparées
              </h3>
              <div className="space-y-2">
                {versions.length === 0 ? (
                  <div className="text-sm text-white/50 py-6 text-center">
                    Aucune version enregistrée. Cliquez sur « PATCH · Enregistrer brouillon » pour créer la v1.
                  </div>
                ) : (
                  versions.map((ver) => {
                    const badge = STATUS_BADGE[ver.status];
                    const isSelected = selectedVersion?.id === ver.id;
                    return (
                      <div
                        key={ver.id}
                        onClick={() => setSelectedVersionId(ver.id)}
                        className={`p-4 rounded-2xl border transition cursor-pointer ${
                          isSelected ? 'bg-[#A855F7]/15 border-[#A855F7]/60' : 'bg-black/30 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white">v{ver.versionNumber}</span>
                            <span className="text-sm font-semibold text-white">{ver.label}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] border ${badge.cls}`}>{badge.label}</span>
                            {ver.id === activeVersionId && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                                ACTIVE
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {(ver.status === 'DRAFT' || ver.status === 'PREVIEWED') && canValidate && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleValidate(ver); }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[11px] text-emerald-200 font-semibold"
                              >
                                Valider
                              </button>
                            )}
                            {ver.status === 'VALIDATED' && canPublish && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handlePublish(ver); }}
                                className="px-2.5 py-1 rounded-lg bg-[#9333EA] text-[11px] text-white font-semibold"
                              >
                                Publier
                              </button>
                            )}
                            {ver.status !== 'PUBLISHED' && ver.status !== 'REJECTED' && canValidate && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onRejectVersion(ver.id, 'Refusée depuis l’historique.'); }}
                                className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/35 text-[11px] text-rose-200"
                              >
                                Refuser
                              </button>
                            )}
                            {canRollback && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleRollback(ver); }}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[11px] text-amber-200 font-semibold"
                              >
                                Rollback ici
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-white/65 mt-1">{ver.summary}</p>
                        <div className="text-[11px] text-white/45 mt-1.5 flex flex-wrap gap-3">
                          <span>Par : {ver.createdByEmail}</span>
                          {ver.changedSections?.length > 0 && <span>Sections : {ver.changedSections.join(', ')}</span>}
                          {ver.publishedAt && <span>Publié : {new Date(ver.publishedAt).toLocaleString('fr-FR')}</span>}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {controlReleases.length > 0 && (
                <div className="pt-4 border-t border-white/10 space-y-2">
                  <div className="text-xs font-bold text-white/75 flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-[#C084FC]" /> Registre `SONORA_RELEASE_MANAGER` (Control Engine)
                  </div>
                  {controlReleases.slice(0, 6).map((rel) => (
                    <div key={rel.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-black/25 border border-white/10 text-xs">
                      <span className="text-white font-mono">{rel.releaseTag}</span>
                      <span className="text-white/75 flex-1 mx-3 truncate">{rel.title}</span>
                      <span className="text-emerald-300 font-semibold">{rel.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right live preview column */}
        <div className="space-y-4">
          <div className="bg-[#120D22] border border-white/10 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#C084FC]" /> Prévisualisation avant publication
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-200 border border-amber-400/30">
                Brouillon
              </span>
            </div>

            <div
              className="rounded-2xl p-4 border border-white/15 space-y-3 overflow-hidden"
              style={{ backgroundColor: draft.colors.surfaceBgColor, color: draft.colors.textColor }}
            >
              <div className="flex items-center gap-2.5">
                {draft.logoDataUrl ? (
                  <img src={draft.logoDataUrl} alt="Logo" className="w-9 h-9 rounded-xl object-cover" />
                ) : (
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm text-white"
                    style={{ backgroundColor: draft.colors.primaryColor }}
                  >
                    {draft.brandName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="font-black text-sm leading-tight">{draft.brandName}</div>
                  <div className="text-[11px] opacity-70">{draft.tagline}</div>
                </div>
              </div>

              {draft.heroBannerDataUrl && (
                <img src={draft.heroBannerDataUrl} alt="Preview" className="w-full h-24 rounded-xl object-cover" />
              )}

              <div>
                <div className="text-[10px] uppercase tracking-wider font-bold" style={{ color: draft.colors.accentColor }}>
                  {draft.heroKicker}
                </div>
                <div className="font-extrabold text-base leading-snug">{draft.heroHeadline}</div>
                <div className="text-xs opacity-75 mt-1">{draft.heroSubtitle}</div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-white"
                  style={{ background: `linear-gradient(90deg, ${draft.colors.primaryColor}, ${draft.colors.secondaryColor})` }}
                >
                  {draft.heroCtaLabel}
                </span>
                <span className="text-[11px] font-mono opacity-80">
                  {draft.currencyName} ({draft.currencySymbol})
                </span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-white/80">Différences vs version publiée :</div>
              {localDiffSections.length === 0 ? (
                <div className="text-white/45">Identique à la configuration publique en direct.</div>
              ) : (
                localDiffSections.map((s) => (
                  <div key={s} className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-400/25 text-amber-200">
                    Modifié : {s}
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-white/10 text-[11px] text-white/55 space-y-1">
              <div>Menus actifs : {draft.menus.filter((m) => m.enabled).length} / {draft.menus.length}</div>
              <div>Pub lancement : {draft.featureFlags.promoLaunchScreenEnabled ? 'Activée' : 'Désactivée'} ({draft.displaySettings.promoLaunchSkipAfterSec}s skip)</div>
              <div>Pubs photo : {draft.featureFlags.imageAdsEnabled ? `Oui (${draft.displaySettings.promoImageDurationSec}s)` : 'Non'}</div>
              <div>Pubs vidéo : {draft.featureFlags.videoAdsEnabled ? 'Oui' : 'Non'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
