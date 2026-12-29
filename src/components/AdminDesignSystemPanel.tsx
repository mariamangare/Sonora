import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Lock,
  Palette,
  Plus,
  Rocket,
  Sparkles,
  Unlock,
} from 'lucide-react';
import {
  DesignComponentCategory,
  DesignSystemComponentRecord,
  DesignSystemTokens,
} from '../types';

interface AdminDesignSystemPanelProps {
  actorEmail: string;
  isFounder: boolean;
  tokens: DesignSystemTokens;
  components: DesignSystemComponentRecord[];
  onPublishTokens: (nextTokens: DesignSystemTokens, note: string) => Promise<void>;
  onSaveComponent: (comp: Omit<DesignSystemComponentRecord, 'updatedAt'>) => Promise<void>;
  onDeprecateComponent: (comp: DesignSystemComponentRecord, reason: string) => Promise<void>;
}

const DEFAULT_COMPONENT_CATEGORIES: Array<{ id: DesignComponentCategory; label: string }> = [
  { id: 'button', label: 'Boutons' },
  { id: 'card', label: 'Cartes' },
  { id: 'list', label: 'Listes' },
  { id: 'menu', label: 'Menus' },
  { id: 'audio_player', label: 'Lecteur audio' },
  { id: 'navigation', label: 'Navigation' },
  { id: 'form', label: 'Formulaires' },
  { id: 'interactive', label: 'Éléments interactifs' },
];

export const AdminDesignSystemPanel: React.FC<AdminDesignSystemPanelProps> = ({
  actorEmail,
  isFounder,
  tokens,
  components,
  onPublishTokens,
  onSaveComponent,
  onDeprecateComponent,
}) => {
  const [draft, setDraft] = useState<DesignSystemTokens>(tokens);
  const [releaseNote, setReleaseNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // New component form
  const [compName, setCompName] = useState('');
  const [compCategory, setCompCategory] = useState<DesignComponentCategory>('button');
  const [compPurpose, setCompPurpose] = useState('');
  const [compProps, setCompProps] = useState('variant, size, disabled, onClick');
  const [compStates, setCompStates] = useState('default, hover, active, disabled');
  const [compInteractions, setCompInteractions] = useState('Clic, focus clavier, retour tactile');
  const [compResponsive, setCompResponsive] = useState('100% mobile, taille généreuse desktop');
  const [compVersion, setCompVersion] = useState('1.0.0');
  const [compDeps, setCompDeps] = useState('lucide-react');

  const handlePublish = async () => {
    if (!isFounder) {
      setFeedback({ kind: 'err', text: 'Validation fondateur requise pour publier le Design System.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const bump = draft.version === tokens.version ? incrementPatch(tokens.version) : draft.version;
      await onPublishTokens(
        { ...draft, version: bump, founderApproved: true, updatedByEmail: actorEmail },
        releaseNote.trim() || `Mise à jour globale des tokens Design System v${bump}`
      );
      setDraft((prev) => ({ ...prev, version: bump }));
      setReleaseNote('');
      setFeedback({
        kind: 'ok',
        text: `Design System v${bump} publié en direct et tracé dans SONORA_RELEASE_MANAGER !`,
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur publication tokens.' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddComponent = async () => {
    if (!compName.trim() || !compPurpose.trim()) {
      setFeedback({ kind: 'err', text: 'Renseignez le nom et la fonction du composant.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const id = `cmp_${compName.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40)}_${Date.now().toString(36).slice(-4)}`;
      await onSaveComponent({
        id,
        name: compName.trim(),
        category: compCategory,
        purpose: compPurpose.trim(),
        propsSpec: compProps.trim(),
        visualStates: compStates.split(',').map((s) => s.trim()).filter(Boolean),
        interactions: compInteractions.trim(),
        responsiveRules: compResponsive.trim(),
        version: compVersion.trim() || '1.0.0',
        dependencies: compDeps.split(',').map((s) => s.trim()).filter(Boolean),
        status: 'active',
        founderLocked: true,
        updatedByEmail: actorEmail,
      });
      setCompName('');
      setCompPurpose('');
      setFeedback({ kind: 'ok', text: `Composant « ${compName} » enregistré et documenté.` });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur enregistrement composant.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-[#211035] via-[#140B26] to-[#0B0617] border-2 border-[#EC4899]/40 rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-[#EC4899]/20 border border-[#EC4899]/45 text-pink-200">
                SONORA_DESIGN_SYSTEM
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/75">
                Version active : v{tokens.version}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                Lié à SONORA_RELEASE_MANAGER
              </span>
            </div>
            <h2 className="text-2xl font-black text-white">Règles graphiques centralisées & registre des composants</h2>
            <p className="text-sm text-white/70">
              Centralise les couleurs, typographies, espacements, boutons, cartes, menus, lecteur audio, navigation,
              formulaires et règles responsive. Les composants obsolètes ne sont <strong className="text-white">jamais supprimés silencieusement</strong>{' '}
              (statut <code className="text-amber-300">deprecated</code>) et chaque version est historisée.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={releaseNote}
              onChange={(e) => setReleaseNote(e.target.value)}
              placeholder="Note de release (optionnel)"
              className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
            />
            <button
              type="button"
              disabled={busy || !isFounder}
              onClick={handlePublish}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white text-sm font-bold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              <Rocket className="w-4 h-4" /> Publier Design System
            </button>
          </div>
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

      {/* Tokens + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-[#120D22] border border-white/10 rounded-3xl p-6 space-y-5">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-pink-300" /> Tokens centralisés (appliqués en direct via CSS)
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                { key: 'primaryColor', label: 'Primaire' },
                { key: 'secondaryColor', label: 'Secondaire' },
                { key: 'accentColor', label: 'Accent' },
                { key: 'surfaceColor', label: 'Surface' },
                { key: 'surfaceAltColor', label: 'Surface Alt' },
                { key: 'textColor', label: 'Texte' },
                { key: 'textMutedColor', label: 'Texte atténué' },
                { key: 'borderColor', label: 'Bordure' },
              ] as const
            ).map(({ key, label }) => (
              <div key={key} className="p-2.5 rounded-2xl bg-black/30 border border-white/10 space-y-1.5">
                <div className="text-[11px] text-white/65">{label}</div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={draft[key]}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="w-8 h-8 rounded bg-transparent border border-white/20 cursor-pointer"
                  />
                  <input
                    value={draft[key]}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="w-full px-1.5 py-1 rounded bg-black/40 border border-white/10 text-[11px] font-mono text-white"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1 text-white/70">
              Rayon cartes (px)
              <input
                type="number"
                value={draft.cardRadiusPx}
                onChange={(e) => setDraft({ ...draft, cardRadiusPx: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              />
            </label>
            <label className="space-y-1 text-white/70">
              Rayon boutons (px)
              <input
                type="number"
                value={draft.buttonRadiusPx}
                onChange={(e) => setDraft({ ...draft, buttonRadiusPx: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              />
            </label>
            <label className="space-y-1 text-white/70">
              Taille texte base (px)
              <input
                type="number"
                value={draft.baseFontSizePx}
                onChange={(e) => setDraft({ ...draft, baseFontSizePx: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              />
            </label>
            <label className="space-y-1 text-white/70">
              Gabarit boutons
              <select
                value={draft.buttonSize}
                onChange={(e) => setDraft({ ...draft, buttonSize: e.target.value as DesignSystemTokens['buttonSize'] })}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              >
                <option value="compact">Compact</option>
                <option value="generous">Généreux (Spotify)</option>
                <option value="hero">Immense (Hero)</option>
              </select>
            </label>
            <label className="space-y-1 text-white/70">
              Colonnes Mobile
              <input
                type="number"
                min={1}
                max={3}
                value={draft.mobileCols}
                onChange={(e) => setDraft({ ...draft, mobileCols: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              />
            </label>
            <label className="space-y-1 text-white/70">
              Colonnes Tablette
              <input
                type="number"
                min={2}
                max={5}
                value={draft.tabletCols}
                onChange={(e) => setDraft({ ...draft, tabletCols: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              />
            </label>
            <label className="space-y-1 text-white/70">
              Colonnes Ordinateur
              <input
                type="number"
                min={3}
                max={8}
                value={draft.desktopCols}
                onChange={(e) => setDraft({ ...draft, desktopCols: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              />
            </label>
            <label className="space-y-1 text-white/70">
              Espacement (px)
              <input
                type="number"
                value={draft.sectionGapPx}
                onChange={(e) => setDraft({ ...draft, sectionGapPx: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              />
            </label>
          </div>
        </div>

        {/* Live Component Preview */}
        <div className="bg-[#120D22] border border-white/10 rounded-3xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-300" /> Aperçu des tokens
          </h3>
          <div
            className="p-4 border space-y-3"
            style={{
              backgroundColor: draft.surfaceColor,
              borderColor: draft.borderColor,
              borderRadius: `${draft.cardRadiusPx}px`,
              color: draft.textColor,
              fontSize: `${draft.baseFontSizePx}px`,
            }}
          >
            <div className="font-black text-base">Carte Sonora</div>
            <p className="text-xs" style={{ color: draft.textMutedColor }}>
              Grille responsive : {draft.mobileCols} / {draft.tabletCols} / {draft.desktopCols} colonnes.
            </p>
            <div className="flex flex-wrap gap-2">
              <span
                className="px-4 py-2 font-bold text-xs text-white"
                style={{
                  borderRadius: `${draft.buttonRadiusPx}px`,
                  background: `linear-gradient(90deg, ${draft.primaryColor}, ${draft.secondaryColor})`,
                }}
              >
                Bouton Principal
              </span>
              <span
                className="px-3 py-2 font-bold text-xs border"
                style={{
                  borderRadius: `${draft.buttonRadiusPx}px`,
                  borderColor: draft.accentColor,
                  color: draft.accentColor,
                }}
              >
                Secondaire
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Documented Component Registry */}
      <div className="bg-[#120D22] border border-white/10 rounded-3xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" /> Registre documenté des composants ({components.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <input
            value={compName}
            onChange={(e) => setCompName(e.target.value)}
            placeholder="Nom (ex. SonoraHeroButton)"
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <select
            value={compCategory}
            onChange={(e) => setCompCategory(e.target.value as DesignComponentCategory)}
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
          >
            {DEFAULT_COMPONENT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
          <input
            value={compVersion}
            onChange={(e) => setCompVersion(e.target.value)}
            placeholder="Version (ex. 1.0.0)"
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white font-mono"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleAddComponent}
            className="px-4 py-2 rounded-xl bg-[#9333EA] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Documenter composant
          </button>
          <input
            value={compPurpose}
            onChange={(e) => setCompPurpose(e.target.value)}
            placeholder="Fonction du composant"
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white md:col-span-2"
          />
          <input
            value={compProps}
            onChange={(e) => setCompProps(e.target.value)}
            placeholder="Propriétés"
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white md:col-span-2"
          />
          <input
            value={compStates}
            onChange={(e) => setCompStates(e.target.value)}
            placeholder="États visuels (séparés par virgule)"
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <input
            value={compInteractions}
            onChange={(e) => setCompInteractions(e.target.value)}
            placeholder="Interactions"
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <input
            value={compResponsive}
            onChange={(e) => setCompResponsive(e.target.value)}
            placeholder="Règles responsive"
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <input
            value={compDeps}
            onChange={(e) => setCompDeps(e.target.value)}
            placeholder="Dépendances"
            className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {components.map((cmp) => (
            <div key={cmp.id} className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">{cmp.name}</span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white/10 text-white/75">v{cmp.version}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] border ${
                      cmp.status === 'active'
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                        : cmp.status === 'deprecated'
                        ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                        : 'bg-white/10 border-white/20 text-white/75'
                    }`}
                  >
                    {cmp.status}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span title={cmp.founderLocked ? 'Verrouillé par le fondateur' : 'Modifiable'}>
                    {cmp.founderLocked ? <Lock className="w-3.5 h-3.5 text-emerald-400" /> : <Unlock className="w-3.5 h-3.5 text-white/40" />}
                  </span>
                  {cmp.status !== 'deprecated' && (
                    <button
                      type="button"
                      onClick={() => onDeprecateComponent(cmp, 'Marqué obsolète — conservé dans l’historique.')}
                      className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-[10px] text-amber-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Archive className="w-3 h-3" /> Déprécier
                    </button>
                  )}
                </div>
              </div>
              <p className="text-white/70">{cmp.purpose}</p>
              <div className="text-[11px] text-white/50 space-y-0.5">
                <div>Props : <span className="font-mono text-white/75">{cmp.propsSpec}</span></div>
                <div>États : {cmp.visualStates.join(', ')}</div>
                <div>Responsive : {cmp.responsiveRules}</div>
                {cmp.deprecationNote && <div className="text-amber-300">Note : {cmp.deprecationNote}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

function incrementPatch(ver: string): string {
  const parts = ver.split('.').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return '1.0.1';
  return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
}
