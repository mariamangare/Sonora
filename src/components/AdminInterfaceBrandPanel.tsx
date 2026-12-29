import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileImage,
  FolderOpen,
  History,
  ImagePlus,
  Layers,
  Lock,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Unlock,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  BrandAssetFormat,
  BrandAssetKind,
  BrandAssetStatus,
  BrandIdentityAsset,
  DesignLibraryItem,
  InterfaceRefStatus,
  InterfaceReference,
  UiSpecEnginePolicy,
} from '../types';
import {
  BRAND_ASSET_KINDS,
  BRAND_STATUS_LABELS,
  CAHIER_REFS_LIST,
  DEFAULT_UI_SPEC_POLICY,
  INITIAL_INTERFACE_REFERENCE_TEMPLATES,
  INTERFACE_STATUS_LABELS,
  REFERENCE_PLATFORMS_LIST,
  SONORA_INTERFACES_LIST,
  SPEC_CODE,
  buildSonoraLogoSvg,
  compressImageFileToDataUrl,
  evaluateInterfaceCompliance,
  formatToExtension,
  rasterizeSvgToDataUrl,
  svgMarkupToDataUrl,
  triggerDownload,
} from '../data/interfaceMediaPresets';

type PanelSubTab = 'references' | 'spec_engine' | 'brand' | 'library';

export interface AdminInterfaceBrandPanelProps {
  currentEmail: string;
  brandName: string;
  brandTagline?: string;
  uiSpecPolicy: UiSpecEnginePolicy;
  interfaceReferences: InterfaceReference[];
  brandIdentityAssets: BrandIdentityAsset[];
  designLibraryItems: DesignLibraryItem[];
  onSaveUiSpecPolicy: (policy: UiSpecEnginePolicy) => Promise<void>;
  onSaveInterfaceRef: (
    ref: Omit<InterfaceReference, 'updatedAt'>,
    summary: string
  ) => Promise<void>;
  onReviewInterfaceRef: (
    ref: InterfaceReference,
    decision: InterfaceRefStatus,
    note: string
  ) => Promise<void>;
  onDeleteInterfaceRef: (ref: InterfaceReference) => Promise<void>;
  onSaveBrandAsset: (
    asset: Omit<BrandIdentityAsset, 'updatedAt'>,
    summary: string
  ) => Promise<void>;
  onReviewBrandAsset: (
    asset: BrandIdentityAsset,
    decision: BrandAssetStatus,
    note: string
  ) => Promise<void>;
  onPublishBrandAsset: (asset: BrandIdentityAsset) => Promise<void>;
  onDeleteBrandAsset: (asset: BrandIdentityAsset) => Promise<void>;
}

const makeLocalId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export const AdminInterfaceBrandPanel: React.FC<AdminInterfaceBrandPanelProps> = ({
  currentEmail,
  brandName,
  brandTagline,
  uiSpecPolicy,
  interfaceReferences,
  brandIdentityAssets,
  designLibraryItems,
  onSaveUiSpecPolicy,
  onSaveInterfaceRef,
  onReviewInterfaceRef,
  onDeleteInterfaceRef,
  onSaveBrandAsset,
  onReviewBrandAsset,
  onPublishBrandAsset,
  onDeleteBrandAsset,
}) => {
  const [subTab, setSubTab] = useState<PanelSubTab>('references');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // ---------- 1. INTERFACE REFERENCES STATE ----------
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [refTitle, setRefTitle] = useState('');
  const [refPlatform, setRefPlatform] = useState(REFERENCE_PLATFORMS_LIST[0]);
  const [refInterface, setRefInterface] = useState(SONORA_INTERFACES_LIST[0]);
  const [refCahier, setRefCahier] = useState(CAHIER_REFS_LIST[0]);
  const [refImageDataUrl, setRefImageDataUrl] = useState('');
  const [refImageName, setRefImageName] = useState('');
  const [refTechDesc, setRefTechDesc] = useState('');
  const [refDimensions, setRefDimensions] = useState(
    'Desktop 1440×900 · Tablette 768×1024 · Mobile 390×844'
  );
  const [refDisplayRules, setRefDisplayRules] = useState('');
  const [refComponentsText, setRefComponentsText] = useState('');
  const [refInteractions, setRefInteractions] = useState('');
  const [refMobileRules, setRefMobileRules] = useState('');
  const [refTabletRules, setRefTabletRules] = useState('');
  const [refDesktopRules, setRefDesktopRules] = useState('');
  const [refSummaryNote, setRefSummaryNote] = useState('');
  const [reviewRefNotes, setReviewRefNotes] = useState<Record<string, string>>({});
  const [historyRef, setHistoryRef] = useState<InterfaceReference | null>(null);
  const refFileInput = useRef<HTMLInputElement>(null);

  // ---------- 2. UI SPEC ENGINE STATE ----------
  const [policyDraft, setPolicyDraft] = useState<UiSpecEnginePolicy>(
    uiSpecPolicy || DEFAULT_UI_SPEC_POLICY
  );

  // ---------- 3. BRAND IDENTITY STATE ----------
  const [assetKind, setAssetKind] = useState<BrandAssetKind>('main_logo');
  const [assetTitle, setAssetTitle] = useState('Logo principal Sonora');
  const [assetBrandName, setAssetBrandName] = useState(brandName || 'SONORA');
  const [assetTagline, setAssetTagline] = useState(
    brandTagline || 'MUSIQUE · DÉCOUVERTE · CONNEXION'
  );
  const [assetPrimary, setAssetPrimary] = useState('#1DB954');
  const [assetSecondary, setAssetSecondary] = useState('#8B2DF5');
  const [assetBg, setAssetBg] = useState('#0B0816');
  const [assetConcept, setAssetConcept] = useState(
    'Symbole original unissant les ondes sonores (musique), l’étoile-boussole (découverte), la courbe ascendante (mouvement) et l’anneau orbital (connexion).'
  );
  const [customSvgMarkup, setCustomSvgMarkup] = useState<string | null>(null);
  const [customPreviewUrl, setCustomPreviewUrl] = useState<string | null>(null);
  const [customSourceFormat, setCustomSourceFormat] = useState<BrandAssetFormat>('svg');
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [reviewAssetNotes, setReviewAssetNotes] = useState<Record<string, string>>({});
  const [publishConfirmAsset, setPublishConfirmAsset] = useState<BrandIdentityAsset | null>(null);
  const [historyAsset, setHistoryAsset] = useState<BrandIdentityAsset | null>(null);
  const logoFileInput = useRef<HTMLInputElement>(null);

  // ---------- 4. CENTRAL LIBRARY STATE ----------
  const [libSearch, setLibSearch] = useState('');
  const [libCategory, setLibCategory] = useState<'all' | 'interface_reference' | 'brand_asset'>(
    'all'
  );
  const [libFormat, setLibFormat] = useState<'all' | 'spec' | 'svg' | 'png' | 'jpeg'>('all');

  const notify = (kind: 'ok' | 'err', text: string) => {
    setFeedback({ kind, text });
    window.setTimeout(() => setFeedback(null), 5000);
  };

  // Sync preview SVG for live Brand Builder
  const liveSvgMarkup = useMemo(() => {
    if (customSvgMarkup) return customSvgMarkup;
    return buildSonoraLogoSvg(assetKind, {
      brandName: assetBrandName || 'SONORA',
      tagline: assetTagline,
      primaryColor: assetPrimary,
      secondaryColor: assetSecondary,
      backgroundColor: assetBg,
    });
  }, [
    customSvgMarkup,
    assetKind,
    assetBrandName,
    assetTagline,
    assetPrimary,
    assetSecondary,
    assetBg,
  ]);

  const livePreviewSrc = useMemo(() => {
    if (customPreviewUrl && !customSvgMarkup) return customPreviewUrl;
    return svgMarkupToDataUrl(liveSvgMarkup);
  }, [customPreviewUrl, customSvgMarkup, liveSvgMarkup]);

  const currentPublishedLogo = useMemo(
    () => brandIdentityAssets.find((a) => a.isPublishedLive),
    [brandIdentityAssets]
  );

  // Keep local policy draft synced if props update
  React.useEffect(() => {
    setPolicyDraft(uiSpecPolicy);
  }, [uiSpecPolicy]);

  // ---------- HANDLERS: INTERFACE REFERENCES ----------
  const resetRefForm = () => {
    setEditingRefId(null);
    setRefTitle('');
    setRefPlatform(REFERENCE_PLATFORMS_LIST[0]);
    setRefInterface(SONORA_INTERFACES_LIST[0]);
    setRefCahier(CAHIER_REFS_LIST[0]);
    setRefImageDataUrl('');
    setRefImageName('');
    setRefTechDesc('');
    setRefDimensions('Desktop 1440×900 · Tablette 768×1024 · Mobile 390×844');
    setRefDisplayRules('');
    setRefComponentsText('');
    setRefInteractions('');
    setRefMobileRules('');
    setRefTabletRules('');
    setRefDesktopRules('');
    setRefSummaryNote('');
  };

  const loadRefIntoForm = (ref: InterfaceReference) => {
    setEditingRefId(ref.id);
    setRefTitle(ref.title);
    setRefPlatform(ref.referencePlatform);
    setRefInterface(ref.sonoraInterface);
    setRefCahier(ref.cahierRef);
    setRefImageDataUrl(ref.referenceImageDataUrl);
    setRefImageName(ref.referenceImageName || '');
    setRefTechDesc(ref.technicalDescription);
    setRefDimensions(ref.displayDimensions);
    setRefDisplayRules(ref.displayRules);
    setRefComponentsText(ref.requiredComponents.join(', '));
    setRefInteractions(ref.expectedInteractions);
    setRefMobileRules(ref.mobileRules);
    setRefTabletRules(ref.tabletRules);
    setRefDesktopRules(ref.desktopRules);
    setRefSummaryNote(
      ref.isLocked
        ? `Proposition de révision pour la v${ref.version + 1} (soumise au fondateur)`
        : ''
    );
    setSubTab('references');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadRefScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setBusy(true);
      const compressed = await compressImageFileToDataUrl(file, 1000, 175000, 'image/jpeg');
      setRefImageDataUrl(compressed);
      setRefImageName(file.name.slice(0, 120));
      notify('ok', `Capture « ${file.name} » compressée et prête.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur import capture.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const parsedComponents = useMemo(
    () =>
      refComponentsText
        .split(/[\n,;]+/)
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 40),
    [refComponentsText]
  );

  const draftCompliance = useMemo(
    () =>
      evaluateInterfaceCompliance(
        {
          referenceImageDataUrl: refImageDataUrl,
          requiredComponents: parsedComponents,
          mobileRules: refMobileRules,
          tabletRules: refTabletRules,
          desktopRules: refDesktopRules,
          displayDimensions: refDimensions,
          displayRules: refDisplayRules,
          status: 'pending_approval',
          isLocked: false,
        },
        uiSpecPolicy
      ),
    [
      refImageDataUrl,
      parsedComponents,
      refMobileRules,
      refTabletRules,
      refDesktopRules,
      refDimensions,
      refDisplayRules,
      uiSpecPolicy,
    ]
  );

  const handleSaveRefSubmit = async (targetStatus: 'draft' | 'pending_approval') => {
    if (refTitle.trim().length < 2) {
      notify('err', 'Indiquez un titre de référence d’au moins 2 caractères.');
      return;
    }
    try {
      setBusy(true);
      const existing = editingRefId
        ? interfaceReferences.find((r) => r.id === editingRefId)
        : undefined;
      const id = existing ? existing.id : makeLocalId('iref');
      const nextVersion = existing ? existing.version + 1 : 1;
      const nowIso = new Date().toISOString();
      const summary =
        refSummaryNote.trim() ||
        (existing
          ? `Mise à jour v${nextVersion} soumise à validation fondateur`
          : 'Création de la fiche de référence');

      // Preserve prior snapshot cleanly (keep lightweight history <= 12)
      const previousHistory = existing ? [...existing.versionHistory] : [];
      if (existing) {
        previousHistory.push({
          version: existing.version,
          savedAt: existing.reviewedAt || nowIso,
          savedByEmail: existing.reviewedByEmail || existing.createdByEmail,
          status: existing.status,
          summary: existing.founderNote || `Snapshot v${existing.version}`,
          referenceImageDataUrl:
            existing.referenceImageDataUrl.length <= 28000
              ? existing.referenceImageDataUrl
              : undefined,
          technicalDescription: existing.technicalDescription,
          requiredComponents: existing.requiredComponents,
          mobileRules: existing.mobileRules,
          tabletRules: existing.tabletRules,
          desktopRules: existing.desktopRules,
        });
      }
      const trimmedHistory = previousHistory.slice(-12);

      const payload: Omit<InterfaceReference, 'updatedAt'> = {
        id,
        specCode: SPEC_CODE,
        title: refTitle.trim(),
        referencePlatform: refPlatform,
        sonoraInterface: refInterface,
        cahierRef: refCahier,
        referenceImageDataUrl: refImageDataUrl,
        referenceImageName: refImageName || undefined,
        technicalDescription: refTechDesc.trim(),
        displayDimensions: refDimensions.trim(),
        displayRules: refDisplayRules.trim(),
        requiredComponents: parsedComponents,
        expectedInteractions: refInteractions.trim(),
        mobileRules: refMobileRules.trim(),
        tabletRules: refTabletRules.trim(),
        desktopRules: refDesktopRules.trim(),
        // NEVER silently keep 'approved' on edited specs; always require founder re-approval
        status: targetStatus,
        isLocked: false,
        version: nextVersion,
        founderNote: existing?.isLocked
          ? `Proposition de modification de la version verrouillée v${existing.version}.`
          : refSummaryNote.trim() || undefined,
        createdByEmail: existing?.createdByEmail || currentEmail,
        versionHistory: trimmedHistory,
      };

      await onSaveInterfaceRef(payload, summary);
      notify(
        'ok',
        targetStatus === 'pending_approval'
          ? `Référence « ${payload.title} » (v${nextVersion}) soumise à la validation du fondateur.`
          : `Brouillon « ${payload.title} » enregistré.`
      );
      resetRefForm();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedReconstructedRefs = async () => {
    try {
      setBusy(true);
      let created = 0;
      for (const tpl of INITIAL_INTERFACE_REFERENCE_TEMPLATES) {
        const exists = interfaceReferences.some((r) => r.title === tpl.title);
        if (exists) continue;
        await onSaveInterfaceRef(
          {
            ...tpl,
            id: makeLocalId('iref'),
            createdByEmail: currentEmail,
          },
          'Importation de la spécification reconstituée (en attente de capture et validation)'
        );
        created += 1;
      }
      notify(
        'ok',
        created > 0
          ? `${created} spécification(s) reconstituée(s) ajoutée(s) en attente de validation.`
          : 'Les spécifications reconstituées existent déjà.'
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur d’initialisation.');
    } finally {
      setBusy(false);
    }
  };

  const handleFounderReviewRef = async (
    ref: InterfaceReference,
    decision: InterfaceRefStatus
  ) => {
    const note = (reviewRefNotes[ref.id] || '').trim();
    if (decision === 'approved') {
      const check = evaluateInterfaceCompliance(ref, uiSpecPolicy);
      if (!check.isCompliant) {
        const failed = check.checks
          .filter((c) => c.blocking && !c.passed)
          .map((c) => c.label)
          .join(', ');
        notify(
          'err',
          `Validation bloquée par le moteur UI Spec. Manquant : ${failed}.`
        );
        return;
      }
    }
    if ((decision === 'revision_requested' || decision === 'rejected') && note.length < 3) {
      notify('err', 'Ajoutez une note explicative pour la modification ou le refus.');
      return;
    }
    try {
      setBusy(true);
      await onReviewInterfaceRef(ref, decision, note);
      setReviewRefNotes((prev) => ({ ...prev, [ref.id]: '' }));
      notify(
        'ok',
        decision === 'approved'
          ? `Interface « ${ref.title} » validée et verrouillée !`
          : decision === 'revision_requested'
            ? `Demande de modification enregistrée pour « ${ref.title} ».`
            : `Référence « ${ref.title} » refusée.`
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur de validation.');
    } finally {
      setBusy(false);
    }
  };

  // ---------- HANDLERS: UI SPEC ENGINE ----------
  const handleSavePolicyClick = async () => {
    try {
      setBusy(true);
      await onSaveUiSpecPolicy({
        ...policyDraft,
        id: 'default',
        specCode: SPEC_CODE,
        updatedByEmail: currentEmail,
      });
      notify('ok', 'Règles du moteur SONORA_UI_SPECIFICATION_ENGINE enregistrées.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur sauvegarde règles.');
    } finally {
      setBusy(false);
    }
  };

  // ---------- HANDLERS: BRAND IDENTITY MANAGER ----------
  const handleSelectKind = (kind: BrandAssetKind) => {
    setAssetKind(kind);
    setCustomSvgMarkup(null);
    setCustomPreviewUrl(null);
    setCustomSourceFormat('svg');
    const meta = BRAND_ASSET_KINDS.find((k) => k.kind === kind);
    if (meta && !editingAssetId) {
      setAssetTitle(`${meta.label} ${assetBrandName || 'Sonora'}`);
    }
  };

  const handleUploadCustomLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setBusy(true);
      const lower = file.name.toLowerCase();
      if (file.type === 'image/svg+xml' || lower.endsWith('.svg')) {
        const text = await file.text();
        if (text.length > 42000) {
          throw new Error('Fichier SVG trop volumineux (max 42 Ko).');
        }
        // Basic security sanitization (strip script/on* handlers)
        const cleanSvg = text
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/\son\w+="[^"]*"/gi, '')
          .replace(/\son\w+='[^']*'/gi, '');
        setCustomSvgMarkup(cleanSvg);
        setCustomPreviewUrl(null);
        setCustomSourceFormat('svg');
        notify('ok', `SVG « ${file.name} » importé et assaini.`);
      } else {
        const isPng = file.type === 'image/png' || lower.endsWith('.png');
        const compressed = await compressImageFileToDataUrl(
          file,
          800,
          155000,
          isPng ? 'image/png' : 'image/jpeg'
        );
        setCustomSvgMarkup(null);
        setCustomPreviewUrl(compressed);
        setCustomSourceFormat(isPng ? 'png' : 'jpeg');
        notify('ok', `Logo « ${file.name} » importé et optimisé.`);
      }
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur import logo.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSaveBrandAssetClick = async (targetStatus: 'draft' | 'pending_approval') => {
    if (assetTitle.trim().length < 2) {
      notify('err', 'Indiquez un titre pour cet actif de marque.');
      return;
    }
    try {
      setBusy(true);
      const meta = BRAND_ASSET_KINDS.find((k) => k.kind === assetKind) || BRAND_ASSET_KINDS[0];
      let previewDataUrl = customPreviewUrl || '';
      if (customSvgMarkup || !customPreviewUrl) {
        previewDataUrl = await rasterizeSvgToDataUrl(
          liveSvgMarkup,
          'png',
          meta.width,
          meta.height,
          assetBg,
          150000
        );
      }

      const existing = editingAssetId
        ? brandIdentityAssets.find((a) => a.id === editingAssetId)
        : undefined;
      const id = existing ? existing.id : makeLocalId('brand');
      const nextVersion = existing ? existing.version + 1 : 1;
      const nowIso = new Date().toISOString();

      const prevHistory = existing ? [...existing.versionHistory] : [];
      if (existing) {
        prevHistory.push({
          version: existing.version,
          savedAt: existing.reviewedAt || nowIso,
          savedByEmail: existing.reviewedByEmail || existing.createdByEmail,
          status: existing.status,
          summary: existing.founderNote || `Snapshot v${existing.version}`,
          sourceFormat: existing.sourceFormat,
          svgMarkup:
            existing.svgMarkup && existing.svgMarkup.length <= 15000
              ? existing.svgMarkup
              : undefined,
        });
      }

      const hasSvg = Boolean(customSvgMarkup || !customPreviewUrl);
      const availableFormats: BrandAssetFormat[] = hasSvg
        ? ['svg', 'png', 'jpeg']
        : [customSourceFormat];

      await onSaveBrandAsset(
        {
          id,
          title: assetTitle.trim(),
          kind: assetKind,
          conceptDescription: assetConcept.trim(),
          brandName: assetBrandName.trim() || 'SONORA',
          tagline: assetTagline.trim() || undefined,
          primaryColor: assetPrimary,
          secondaryColor: assetSecondary,
          backgroundColor: assetBg,
          svgMarkup: hasSvg ? liveSvgMarkup : undefined,
          previewDataUrl,
          sourceFormat: customSourceFormat,
          availableFormats,
          status: targetStatus,
          // NEVER auto-publish a new or edited logo!
          isPublishedLive: false,
          version: nextVersion,
          versionHistory: prevHistory.slice(-12),
          createdByEmail: existing?.createdByEmail || currentEmail,
        },
        existing
          ? `Nouvelle version v${nextVersion} soumise (sans remplacer l’identité publiée)`
          : 'Création de proposition de logo / identité visuelle'
      );

      setEditingAssetId(null);
      notify(
        'ok',
        targetStatus === 'pending_approval'
          ? `Actif « ${assetTitle} » soumis à validation du fondateur (non publié automatiquement).`
          : `Brouillon « ${assetTitle} » enregistré.`
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateFullSuite = async () => {
    try {
      setBusy(true);
      let created = 0;
      for (const meta of BRAND_ASSET_KINDS) {
        const exists = brandIdentityAssets.some((a) => a.kind === meta.kind);
        if (exists) continue;
        const svg = buildSonoraLogoSvg(meta.kind, {
          brandName: assetBrandName || 'SONORA',
          tagline: assetTagline,
          primaryColor: assetPrimary,
          secondaryColor: assetSecondary,
          backgroundColor: assetBg,
        });
        const pngPreview = await rasterizeSvgToDataUrl(
          svg,
          'png',
          meta.width,
          meta.height,
          meta.kind === 'dark_version' ? '#FFFFFF' : assetBg,
          150000
        );
        await onSaveBrandAsset(
          {
            id: makeLocalId('brand'),
            title: `${meta.label} ${assetBrandName || 'Sonora'}`,
            kind: meta.kind,
            conceptDescription: `${meta.usage}. Représente la musique (ondes), la découverte (étoile-boussole), le mouvement (courbe) et la connexion (anneau orbital).`,
            brandName: assetBrandName || 'SONORA',
            tagline: assetTagline || undefined,
            primaryColor: assetPrimary,
            secondaryColor: assetSecondary,
            backgroundColor: meta.kind === 'dark_version' ? '#FFFFFF' : assetBg,
            svgMarkup: svg,
            previewDataUrl: pngPreview,
            sourceFormat: 'svg',
            availableFormats: ['svg', 'png', 'jpeg'],
            status: 'pending_approval',
            isPublishedLive: false,
            version: 1,
            versionHistory: [],
            createdByEmail: currentEmail,
          },
          `Génération de la variante « ${meta.label} » en attente de validation fondateur`
        );
        created += 1;
      }
      notify(
        'ok',
        created > 0
          ? `${created} variante(s) d’identité générée(s) en attente de validation !`
          : 'Les 10 variantes officielles existent déjà.'
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur génération suite.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadBrandAsset = async (
    asset: BrandIdentityAsset,
    format: BrandAssetFormat
  ) => {
    try {
      const slug = asset.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const meta = BRAND_ASSET_KINDS.find((k) => k.kind === asset.kind) || BRAND_ASSET_KINDS[0];

      if (format === 'svg') {
        if (!asset.svgMarkup) {
          notify('err', 'Cet actif a été importé en raster et ne possède pas de source SVG.');
          return;
        }
        triggerDownload(asset.svgMarkup, `${slug}-v${asset.version}.svg`, true);
        return;
      }

      if (asset.svgMarkup) {
        const rendered = await rasterizeSvgToDataUrl(
          asset.svgMarkup,
          format,
          meta.width * 2,
          meta.height * 2,
          asset.backgroundColor || '#0B0816',
          950000
        );
        triggerDownload(rendered, `${slug}-v${asset.version}.${formatToExtension(format)}`);
      } else {
        triggerDownload(
          asset.previewDataUrl,
          `${slug}-v${asset.version}.${formatToExtension(asset.sourceFormat)}`
        );
      }
      notify('ok', `Export ${format.toUpperCase()} téléchargé.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur export.');
    }
  };

  const handleReviewAssetClick = async (
    asset: BrandIdentityAsset,
    decision: BrandAssetStatus
  ) => {
    const note = (reviewAssetNotes[asset.id] || '').trim();
    if ((decision === 'revision_requested' || decision === 'rejected') && note.length < 3) {
      notify('err', 'Veuillez saisir le motif ou la modification souhaitée.');
      return;
    }
    try {
      setBusy(true);
      await onReviewBrandAsset(asset, decision, note);
      setReviewAssetNotes((prev) => ({ ...prev, [asset.id]: '' }));
      notify('ok', `Statut mis à jour : ${BRAND_STATUS_LABELS[decision].label}.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur mise à jour statut.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmPublishLive = async () => {
    if (!publishConfirmAsset) return;
    try {
      setBusy(true);
      await onPublishBrandAsset(publishConfirmAsset);
      notify(
        'ok',
        `« ${publishConfirmAsset.title} » est désormais l’identité visuelle publiée en direct !`
      );
      setPublishConfirmAsset(null);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur lors de la publication.');
    } finally {
      setBusy(false);
    }
  };

  // ---------- FILTERED CENTRAL LIBRARY ----------
  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return designLibraryItems.filter((item) => {
      if (libCategory !== 'all' && item.category !== libCategory) return false;
      if (libFormat !== 'all' && item.format !== libFormat) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [designLibraryItems, libCategory, libFormat, libSearch]);

  const approvedLockedCount = interfaceReferences.filter((r) => r.isLocked).length;
  const pendingRefCount = interfaceReferences.filter((r) => r.status === 'pending_approval').length;
  const pendingBrandCount = brandIdentityAssets.filter((a) => a.status === 'pending_approval').length;

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <div className="rounded-2xl border border-[#2C214A] bg-gradient-to-br from-[#191130] via-[#130E24] to-[#0E0A1B] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-purple-300">
              <span>{SPEC_CODE}</span>
              <span>·</span>
              <span className="text-amber-300">Validation fondateur obligatoire</span>
            </div>
            <h2 className="text-xl md:text-2xl font-extrabold text-white">
              Centre de Références des Interfaces & Identité Visuelle
            </h2>
            <p className="text-xs text-zinc-400 max-w-2xl">
              Gouvernance des maquettes verrouillées, moteur de spécification (7 règles obligatoires),
              création et validation des logos Sonora (SVG, PNG, JPEG) et bibliothèque centrale reliée.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-black/30 border border-zinc-800">
              <div className="text-zinc-400 text-[10px]">Références verrouillées</div>
              <div className="font-bold text-emerald-300">
                {approvedLockedCount} / {interfaceReferences.length}
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-black/30 border border-zinc-800">
              <div className="text-zinc-400 text-[10px]">En attente</div>
              <div className="font-bold text-amber-300">
                {pendingRefCount + pendingBrandCount}
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-black/30 border border-zinc-800">
              <div className="text-zinc-400 text-[10px]">Logos & variantes</div>
              <div className="font-bold text-purple-200">{brandIdentityAssets.length}</div>
            </div>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1">
          {(
            [
              { id: 'references', label: `Références UI (${interfaceReferences.length})`, icon: Layers },
              { id: 'spec_engine', label: 'Moteur UI Spec (7 règles)', icon: ShieldCheck },
              { id: 'brand', label: `Identité & Logos (${brandIdentityAssets.length})`, icon: Sparkles },
              { id: 'library', label: `Bibliothèque Centrale (${designLibraryItems.length})`, icon: FolderOpen },
            ] as { id: PanelSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? 'bg-[#1DB954] text-black border-[#1DB954]'
                    : 'bg-[#130E24] text-zinc-300 border-[#2B204A] hover:border-purple-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-xs font-semibold ${
            feedback.kind === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
          }`}
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          {feedback.text}
        </div>
      )}

      {/* ==================== TAB 1: SONORA_INTERFACE_REFERENCE_CENTER ==================== */}
      {subTab === 'references' && (
        <div className="space-y-6">
          {/* Creation / Revision form */}
          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#1DB954]" />
                  {editingRefId
                    ? 'Proposer une nouvelle version / modifier la référence'
                    : 'SONORA_INTERFACE_REFERENCE_CENTER — Ajouter une référence'}
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Toute modification importante est enregistrée comme nouvelle version et reste en attente
                  de validation du fondateur.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!editingRefId && (
                  <button
                    onClick={handleSeedReconstructedRefs}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-500/40 text-purple-200 hover:bg-purple-500/15 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Importer fiches reconstituées
                  </button>
                )}
                {editingRefId && (
                  <button
                    onClick={resetRefForm}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-300 text-[11px] font-semibold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Annuler
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="lg:col-span-2">
                <label className="text-[11px] font-semibold text-zinc-400">Titre de l’écran</label>
                <input
                  value={refTitle}
                  onChange={(e) => setRefTitle(e.target.value)}
                  placeholder="Ex: Lecteur Audio Plein Écran v1"
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white focus:border-[#1DB954] outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Plateforme de référence
                </label>
                <select
                  value={refPlatform}
                  onChange={(e) => setRefPlatform(e.target.value)}
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                >
                  {REFERENCE_PLATFORMS_LIST.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Interface SONORA concernée
                </label>
                <select
                  value={refInterface}
                  onChange={(e) => setRefInterface(e.target.value)}
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                >
                  {SONORA_INTERFACES_LIST.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Cahier des charges correspondant
                </label>
                <select
                  value={refCahier}
                  onChange={(e) => setRefCahier(e.target.value)}
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                >
                  {CAHIER_REFS_LIST.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Dimensions & résolutions
                </label>
                <input
                  value={refDimensions}
                  onChange={(e) => setRefDimensions(e.target.value)}
                  placeholder="Desktop 1440×900 · Tablette 768×1024 · Mobile 390×844"
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            {/* Screenshot uploader */}
            <div className="rounded-xl border border-dashed border-[#3B2E66] bg-[#0B0816] p-4 flex flex-wrap items-center gap-4">
              <div className="w-40 h-24 rounded-lg bg-[#16102B] border border-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                {refImageDataUrl ? (
                  <img
                    src={refImageDataUrl}
                    alt="Capture de référence"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center text-[10px] text-zinc-500 px-2">
                    <FileImage className="w-5 h-5 mx-auto mb-1 opacity-60" />
                    Capture requise
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-[200px] space-y-2">
                <div className="text-xs font-bold text-white">
                  Capture d’écran précise de référence
                </div>
                <p className="text-[11px] text-zinc-400">
                  Compression automatique sécurisée pour le stockage Cloud. Obligatoire avant
                  verrouillage par le moteur UI Spec.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={refFileInput}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadRefScreenshot}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => refFileInput.current?.click()}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#241B40] hover:bg-[#322658] text-xs font-semibold text-white cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#1DB954]" />
                    Importer la capture
                  </button>
                  {refImageDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setRefImageDataUrl('');
                        setRefImageName('');
                      }}
                      className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Retirer
                    </button>
                  )}
                  {refImageName && (
                    <span className="text-[11px] text-zinc-400 truncate max-w-[200px]">
                      {refImageName}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Description technique
                </label>
                <textarea
                  rows={2}
                  value={refTechDesc}
                  onChange={(e) => setRefTechDesc(e.target.value)}
                  placeholder="Architecture visuelle, hiérarchie, contraste, zones fixes…"
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Règles d’affichage
                </label>
                <textarea
                  rows={2}
                  value={refDisplayRules}
                  onChange={(e) => setRefDisplayRules(e.target.value)}
                  placeholder="Grilles, espacements, rayons, contrastes et limites…"
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Composants nécessaires (séparés par virgules)
                </label>
                <textarea
                  rows={2}
                  value={refComponentsText}
                  onChange={(e) => setRefComponentsText(e.target.value)}
                  placeholder="Sidebar fixe, Barre lecture, Grille cartes, Bouton Publier…"
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Interactions attendues
                </label>
                <textarea
                  rows={2}
                  value={refInteractions}
                  onChange={(e) => setRefInteractions(e.target.value)}
                  placeholder="Clic lecture, glisser-déposer, filtrage instantané…"
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            {/* Responsive rules */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl border border-zinc-800 bg-[#0B0816] p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-200">
                  <Smartphone className="w-3.5 h-3.5 text-[#1DB954]" />
                  Règles Mobile
                </div>
                <textarea
                  rows={2}
                  value={refMobileRules}
                  onChange={(e) => setRefMobileRules(e.target.value)}
                  placeholder="Navigation basse, 2 colonnes, boutons pleine largeur…"
                  className="w-full rounded-lg bg-[#130E24] border border-zinc-800 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#0B0816] p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-200">
                  <Tablet className="w-3.5 h-3.5 text-[#1DB954]" />
                  Règles Tablette
                </div>
                <textarea
                  rows={2}
                  value={refTabletRules}
                  onChange={(e) => setRefTabletRules(e.target.value)}
                  placeholder="Menu repliable, 3 colonnes, lecteur persistant…"
                  className="w-full rounded-lg bg-[#130E24] border border-zinc-800 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#0B0816] p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-200">
                  <Monitor className="w-3.5 h-3.5 text-[#1DB954]" />
                  Règles Ordinateur
                </div>
                <textarea
                  rows={2}
                  value={refDesktopRules}
                  onChange={(e) => setRefDesktopRules(e.target.value)}
                  placeholder="Sidebar 240px fixe, grille 5 colonnes, aperçu sticky…"
                  className="w-full rounded-lg bg-[#130E24] border border-zinc-800 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            {editingRefId && (
              <div>
                <label className="text-[11px] font-semibold text-zinc-400">
                  Motif de la révision (traçabilité)
                </label>
                <input
                  value={refSummaryNote}
                  onChange={(e) => setRefSummaryNote(e.target.value)}
                  placeholder="Décrivez précisément le changement proposé au fondateur"
                  className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                />
              </div>
            )}

            {/* Live Spec Engine pre-check */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800/80">
              <div className="flex items-center gap-2 text-xs">
                {draftCompliance.isCompliant ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    Conforme au moteur UI Spec ({draftCompliance.passedCount}/
                    {draftCompliance.totalCount})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                    <ShieldAlert className="w-4 h-4" />
                    Points à compléter avant verrouillage ({draftCompliance.passedCount}/
                    {draftCompliance.totalCount})
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveRefSubmit('draft')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-700 hover:border-zinc-500 text-xs font-semibold text-zinc-200 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  Enregistrer brouillon
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveRefSubmit('pending_approval')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-xs font-extrabold text-black cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  Soumettre au fondateur
                </button>
              </div>
            </div>
          </div>

          {/* List of saved interface references */}
          <div className="space-y-4">
            {interfaceReferences.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-[#130E24] p-8 text-center text-xs text-zinc-400">
                Aucune référence enregistrée. Ajoutez une fiche ci-dessus ou importez les
                spécifications reconstituées en attente de validation fondateur.
              </div>
            ) : (
              interfaceReferences.map((ref) => {
                const st = INTERFACE_STATUS_LABELS[ref.status];
                const compliance = evaluateInterfaceCompliance(ref, uiSpecPolicy);
                return (
                  <div
                    key={ref.id}
                    className={`rounded-2xl border p-4 bg-[#130E24] space-y-4 ${
                      ref.isLocked ? 'border-emerald-500/40' : 'border-[#2B204A]'
                    }`}
                  >
                    <div className="flex flex-wrap gap-4">
                      {/* Screenshot thumbnail */}
                      <div className="w-full sm:w-52 h-32 rounded-xl overflow-hidden border border-zinc-800 bg-[#0B0816] shrink-0 flex items-center justify-center">
                        {ref.referenceImageDataUrl ? (
                          <img
                            src={ref.referenceImageDataUrl}
                            alt={ref.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center text-[11px] text-amber-300/80 px-3">
                            <FileImage className="w-6 h-6 mx-auto mb-1 opacity-70" />
                            Capture manquante
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-[240px] space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-white">{ref.title}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${st.color}`}
                          >
                            {st.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 text-[10px] font-semibold">
                            v{ref.version}
                          </span>
                          {ref.isLocked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                              <Lock className="w-3 h-3" />
                              Verrouillée
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-400">
                          <span>
                            Référence :{' '}
                            <strong className="text-purple-200">{ref.referencePlatform}</strong>
                          </span>
                          <span>
                            Interface :{' '}
                            <strong className="text-white">{ref.sonoraInterface}</strong>
                          </span>
                          <span>{ref.cahierRef}</span>
                        </div>

                        {ref.technicalDescription && (
                          <p className="text-xs text-zinc-300 leading-relaxed">
                            {ref.technicalDescription}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-1.5">
                          {ref.requiredComponents.slice(0, 8).map((comp, idx) => (
                            <span
                              key={`${ref.id}_c_${idx}`}
                              className="px-2 py-0.5 rounded bg-[#1E1638] border border-[#34275E] text-[10px] text-purple-100"
                            >
                              {comp}
                            </span>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1 text-[10px] text-zinc-400">
                          <div>
                            <strong className="text-zinc-200">Mobile :</strong>{' '}
                            {ref.mobileRules || 'Non défini'}
                          </div>
                          <div>
                            <strong className="text-zinc-200">Tablette :</strong>{' '}
                            {ref.tabletRules || 'Non défini'}
                          </div>
                          <div>
                            <strong className="text-zinc-200">Desktop :</strong>{' '}
                            {ref.desktopRules || 'Non défini'}
                          </div>
                        </div>

                        {ref.founderNote && (
                          <div className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-1.5">
                            <strong>Note fondateur :</strong> {ref.founderNote}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Founder validation & actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-800/80">
                      <div className="flex items-center gap-2 text-[11px]">
                        <span
                          className={
                            compliance.isCompliant
                              ? 'text-emerald-300 font-semibold'
                              : 'text-amber-300 font-semibold'
                          }
                        >
                          Moteur UI Spec : {compliance.passedCount}/{compliance.totalCount} règles
                        </span>
                        <button
                          type="button"
                          onClick={() => setHistoryRef(ref)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                        >
                          <History className="w-3 h-3" />
                          Historique ({ref.versionHistory.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => loadRefIntoForm(ref)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          {ref.isLocked ? 'Proposer révision' : 'Modifier'}
                        </button>
                        {!ref.isLocked && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onDeleteInterfaceRef(ref)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Supprimer
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={reviewRefNotes[ref.id] || ''}
                          onChange={(e) =>
                            setReviewRefNotes((prev) => ({ ...prev, [ref.id]: e.target.value }))
                          }
                          placeholder="Motif / remarque fondateur…"
                          className="rounded-lg bg-[#0B0816] border border-zinc-800 px-2.5 py-1.5 text-[11px] text-white w-48"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleFounderReviewRef(ref, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1DB954] hover:bg-[#1ed760] text-[11px] font-extrabold text-black cursor-pointer disabled:opacity-50"
                        >
                          <Lock className="w-3 h-3" />
                          Accepter & verrouiller
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleFounderReviewRef(ref, 'revision_requested')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-[11px] font-semibold text-purple-200 cursor-pointer"
                        >
                          Demander modif.
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleFounderReviewRef(ref, 'rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-[11px] font-semibold text-rose-300 cursor-pointer"
                        >
                          Refuser
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: SONORA_UI_SPECIFICATION_ENGINE ==================== */}
      {subTab === 'spec_engine' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#1DB954]" />
                  SONORA_UI_SPECIFICATION_ENGINE
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Aucune interface validée par le fondateur ne peut être réorganisée arbitrairement.
                  Ces 7 règles gouvernent toutes les propositions UI.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  setPolicyDraft((prev) => ({ ...prev, founderLocked: !prev.founderLocked }))
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  policyDraft.founderLocked
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                }`}
              >
                {policyDraft.founderLocked ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
                {policyDraft.founderLocked ? 'Verrouillé par le fondateur' : 'Déverrouillé (édition)'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                {
                  key: 'FIXED_LAYOUT' as const,
                  value: policyDraft.FIXED_LAYOUT,
                  display: String(policyDraft.FIXED_LAYOUT),
                  desc: 'Impose des dimensions et grilles fixes documentées.',
                  toggle: () =>
                    setPolicyDraft((p) => ({ ...p, FIXED_LAYOUT: !p.FIXED_LAYOUT })),
                },
                {
                  key: 'NO_AUTONOMOUS_REDESIGN' as const,
                  value: policyDraft.NO_AUTONOMOUS_REDESIGN,
                  display: String(policyDraft.NO_AUTONOMOUS_REDESIGN),
                  desc: 'Interdit toute refonte automatique sans décision fondateur.',
                  toggle: () =>
                    setPolicyDraft((p) => ({
                      ...p,
                      NO_AUTONOMOUS_REDESIGN: !p.NO_AUTONOMOUS_REDESIGN,
                    })),
                },
                {
                  key: 'COMPONENT_SPEC' as const,
                  value: policyDraft.COMPONENT_SPEC === 'REQUIRED',
                  display: policyDraft.COMPONENT_SPEC,
                  desc: 'Exige la liste complète des composants nécessaires.',
                  toggle: () =>
                    setPolicyDraft((p) => ({
                      ...p,
                      COMPONENT_SPEC: p.COMPONENT_SPEC === 'REQUIRED' ? 'OPTIONAL' : 'REQUIRED',
                    })),
                },
                {
                  key: 'REFERENCE_IMAGE_REQUIRED' as const,
                  value: policyDraft.REFERENCE_IMAGE_REQUIRED,
                  display: String(policyDraft.REFERENCE_IMAGE_REQUIRED),
                  desc: 'Bloque la validation tant que la capture exacte manque.',
                  toggle: () =>
                    setPolicyDraft((p) => ({
                      ...p,
                      REFERENCE_IMAGE_REQUIRED: !p.REFERENCE_IMAGE_REQUIRED,
                    })),
                },
                {
                  key: 'RESPONSIVE_LAYOUT' as const,
                  value: policyDraft.RESPONSIVE_LAYOUT === 'REQUIRED',
                  display: policyDraft.RESPONSIVE_LAYOUT,
                  desc: 'Impose les règles mobile, tablette et ordinateur.',
                  toggle: () =>
                    setPolicyDraft((p) => ({
                      ...p,
                      RESPONSIVE_LAYOUT:
                        p.RESPONSIVE_LAYOUT === 'REQUIRED' ? 'OPTIONAL' : 'REQUIRED',
                    })),
                },
                {
                  key: 'DESIGN_APPROVAL_REQUIRED' as const,
                  value: policyDraft.DESIGN_APPROVAL_REQUIRED,
                  display: String(policyDraft.DESIGN_APPROVAL_REQUIRED),
                  desc: 'Exige une validation explicite du fondateur avant application.',
                  toggle: () =>
                    setPolicyDraft((p) => ({
                      ...p,
                      DESIGN_APPROVAL_REQUIRED: !p.DESIGN_APPROVAL_REQUIRED,
                    })),
                },
                {
                  key: 'NO_UNAPPROVED_COMPONENT_REPLACEMENT' as const,
                  value: policyDraft.NO_UNAPPROVED_COMPONENT_REPLACEMENT,
                  display: String(policyDraft.NO_UNAPPROVED_COMPONENT_REPLACEMENT),
                  desc: 'Empêche le remplacement d’un composant validé sans approbation.',
                  toggle: () =>
                    setPolicyDraft((p) => ({
                      ...p,
                      NO_UNAPPROVED_COMPONENT_REPLACEMENT: !p.NO_UNAPPROVED_COMPONENT_REPLACEMENT,
                    })),
                },
              ].map((rule) => (
                <div
                  key={rule.key}
                  className="rounded-xl border border-zinc-800 bg-[#0B0816] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-white font-mono">
                      {rule.key} ={' '}
                      <span className={rule.value ? 'text-[#1DB954]' : 'text-amber-300'}>
                        {rule.display}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400">{rule.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={policyDraft.founderLocked}
                    onClick={rule.toggle}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      rule.value
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                    }`}
                  >
                    {rule.value ? 'Actif' : 'Inactif'}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleSavePolicyClick}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-xs font-extrabold text-black cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                Sauvegarder la politique UI Spec
              </button>
            </div>
          </div>

          {/* Compliance Matrix */}
          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-3">
            <h4 className="text-sm font-extrabold text-white">
              Audit de conformité des références ({interfaceReferences.length})
            </h4>
            {interfaceReferences.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Ajoutez des références d’interface pour lancer l’audit de conformité automatique.
              </p>
            ) : (
              <div className="space-y-2">
                {interfaceReferences.map((ref) => {
                  const ev = evaluateInterfaceCompliance(ref, policyDraft);
                  return (
                    <div
                      key={ref.id}
                      className="rounded-xl border border-zinc-800 bg-[#0B0816] p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-white">
                          {ref.title}{' '}
                          <span className="text-zinc-500 font-normal">({ref.sonoraInterface})</span>
                        </div>
                        <span
                          className={`text-[11px] font-bold ${
                            ev.isCompliant ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {ev.passedCount}/{ev.totalCount} règles satisfaites
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ev.checks.map((c) => (
                          <span
                            key={c.rule}
                            title={c.detail}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono ${
                              c.passed
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {c.passed ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            {c.rule}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: SONORA_BRAND_IDENTITY_MANAGER ==================== */}
      {subTab === 'brand' && (
        <div className="space-y-6">
          {/* Live Generator & Uploader */}
          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#1DB954]" />
                  SONORA_BRAND_IDENTITY_MANAGER — Créateur & Validation des Logos
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Identité originale : musique (ondes), découverte (boussole), mouvement (courbe) et
                  connexion (orbite). Aucun logo ne remplace la version en direct sans « Autoriser la
                  publication ».
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerateFullSuite}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#8B2DF5] bg-[#8B2DF5]/20 hover:bg-[#8B2DF5]/30 text-xs font-bold text-purple-100 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Générer les 10 variantes
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Preview pane */}
              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-xl border border-zinc-800 bg-[radial-gradient(#261c45_1px,transparent_1px)] [background-size:14px_14px] p-4 flex items-center justify-center min-h-[220px]">
                  <img
                    src={livePreviewSrc}
                    alt="Aperçu du logo Sonora"
                    className="max-h-48 max-w-full rounded-lg shadow-xl object-contain"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={logoFileInput}
                    type="file"
                    accept=".svg,image/svg+xml,image/png,image/jpeg"
                    onChange={handleUploadCustomLogo}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoFileInput.current?.click()}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#241B40] hover:bg-[#322658] text-xs font-semibold text-white cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#1DB954]" />
                    Importer SVG / PNG / JPEG
                  </button>
                  {(customSvgMarkup || customPreviewUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomSvgMarkup(null);
                        setCustomPreviewUrl(null);
                        setCustomSourceFormat('svg');
                      }}
                      className="text-[11px] text-purple-300 hover:underline cursor-pointer"
                    >
                      Revenir au générateur vectoriel
                    </button>
                  )}
                </div>
              </div>

              {/* Builder controls */}
              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">
                      Variante d’identité (10 types)
                    </label>
                    <select
                      value={assetKind}
                      onChange={(e) => handleSelectKind(e.target.value as BrandAssetKind)}
                      className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                    >
                      {BRAND_ASSET_KINDS.map((k) => (
                        <option key={k.kind} value={k.kind}>
                          {k.label} ({k.width}×{k.height})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">Titre de l’actif</label>
                    <input
                      value={assetTitle}
                      onChange={(e) => setAssetTitle(e.target.value)}
                      className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">Nom de marque</label>
                    <input
                      value={assetBrandName}
                      onChange={(e) => setAssetBrandName(e.target.value)}
                      className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">Signature / slogan</label>
                    <input
                      value={assetTagline}
                      onChange={(e) => setAssetTagline(e.target.value)}
                      className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">Primaire</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={assetPrimary}
                        onChange={(e) => setAssetPrimary(e.target.value)}
                        className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-[11px] font-mono text-zinc-300">{assetPrimary}</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">Secondaire</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={assetSecondary}
                        onChange={(e) => setAssetSecondary(e.target.value)}
                        className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-[11px] font-mono text-zinc-300">{assetSecondary}</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">Fond</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={assetBg}
                        onChange={(e) => setAssetBg(e.target.value)}
                        className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-[11px] font-mono text-zinc-300">{assetBg}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-zinc-400">
                    Signification & concept
                  </label>
                  <textarea
                    rows={2}
                    value={assetConcept}
                    onChange={(e) => setAssetConcept(e.target.value)}
                    className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveBrandAssetClick('draft')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Brouillon
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveBrandAssetClick('pending_approval')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-xs font-extrabold text-black cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Soumettre au fondateur
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live Brand Status Alert */}
          {currentPublishedLogo && (
            <div className="rounded-xl border border-[#1DB954]/40 bg-[#1DB954]/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={currentPublishedLogo.previewDataUrl}
                  alt={currentPublishedLogo.title}
                  className="h-10 w-16 object-contain rounded bg-[#0B0816] p-1"
                />
                <div className="text-xs">
                  <div className="font-bold text-[#1ed760]">
                    Identité actuellement publiée : {currentPublishedLogo.title} (v
                    {currentPublishedLogo.version})
                  </div>
                  <div className="text-zinc-300 text-[11px]">
                    Protégée : aucun nouveau logo ne peut la remplacer sans cliquer sur « Autoriser
                    la publication ».
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Assets Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {brandIdentityAssets.length === 0 ? (
              <div className="md:col-span-2 rounded-2xl border border-zinc-800 bg-[#130E24] p-8 text-center text-xs text-zinc-400">
                Aucun logo enregistré. Utilisez « Générer les 10 variantes » ou importez un logo
                personnalisé ci-dessus.
              </div>
            ) : (
              brandIdentityAssets.map((asset) => {
                const st = BRAND_STATUS_LABELS[asset.status];
                const meta = BRAND_ASSET_KINDS.find((k) => k.kind === asset.kind);
                return (
                  <div
                    key={asset.id}
                    className={`rounded-2xl border bg-[#130E24] p-4 space-y-3 ${
                      asset.isPublishedLive ? 'border-[#1DB954]/60' : 'border-[#2B204A]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-28 h-20 rounded-xl border border-zinc-800 bg-[#0B0816] p-2 flex items-center justify-center shrink-0">
                        <img
                          src={asset.previewDataUrl}
                          alt={asset.title}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-extrabold text-white truncate">
                            {asset.title}
                          </span>
                          <span className="text-[10px] text-zinc-400">v{asset.version}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${st.color}`}
                          >
                            {st.label}
                          </span>
                          {meta && (
                            <span className="text-[10px] text-zinc-400">{meta.label}</span>
                          )}
                        </div>
                        <p className="text-[10px] text-zinc-400 line-clamp-2">
                          {asset.conceptDescription}
                        </p>
                      </div>
                    </div>

                    {/* Real export buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-800/80">
                      <span className="text-[10px] text-zinc-500 mr-1">Télécharger :</span>
                      {asset.availableFormats.map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => handleDownloadBrandAsset(asset, fmt)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1E1638] hover:bg-[#2E2157] text-[10px] font-bold text-purple-100 uppercase cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          {fmt}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setHistoryAsset(asset)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200 ml-auto cursor-pointer"
                      >
                        <History className="w-3 h-3" />
                        ({asset.versionHistory.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAssetId(asset.id);
                          setAssetKind(asset.kind);
                          setAssetTitle(asset.title);
                          setAssetBrandName(asset.brandName);
                          setAssetTagline(asset.tagline || '');
                          setAssetPrimary(asset.primaryColor);
                          setAssetSecondary(asset.secondaryColor);
                          setAssetBg(asset.backgroundColor);
                          setAssetConcept(asset.conceptDescription);
                          setCustomSvgMarkup(asset.svgMarkup || null);
                          setCustomPreviewUrl(asset.svgMarkup ? null : asset.previewDataUrl);
                          setCustomSourceFormat(asset.sourceFormat);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      {!asset.isPublishedLive && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDeleteBrandAsset(asset)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-[10px] text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {asset.founderNote && (
                      <div className="text-[10px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1">
                        {asset.founderNote}
                      </div>
                    )}

                    {/* Founder validation workflow */}
                    <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                      <input
                        value={reviewAssetNotes[asset.id] || ''}
                        onChange={(e) =>
                          setReviewAssetNotes((prev) => ({
                            ...prev,
                            [asset.id]: e.target.value,
                          }))
                        }
                        placeholder="Commentaire / demande de modification du fondateur…"
                        className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-2.5 py-1.5 text-[11px] text-white"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewAssetClick(asset, 'approved')}
                          className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-[10px] font-bold text-sky-200 cursor-pointer"
                        >
                          Accepter
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewAssetClick(asset, 'revision_requested')}
                          className="px-2.5 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-[10px] font-bold text-purple-200 cursor-pointer"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewAssetClick(asset, 'rejected')}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-[10px] font-bold text-rose-300 cursor-pointer"
                        >
                          Refuser
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewAssetClick(asset, 'final_validated')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-[10px] font-bold text-emerald-200 cursor-pointer"
                        >
                          Valider définitive
                        </button>
                        {(asset.status === 'approved' ||
                          asset.status === 'final_validated' ||
                          asset.status === 'published') && (
                          <button
                            type="button"
                            disabled={busy || asset.isPublishedLive}
                            onClick={() => setPublishConfirmAsset(asset)}
                            className="px-2.5 py-1 rounded-lg bg-[#1DB954] hover:bg-[#1ed760] text-[10px] font-extrabold text-black cursor-pointer disabled:opacity-50"
                          >
                            {asset.isPublishedLive ? 'Publié en direct' : 'Autoriser la publication'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: BIBLIOTHÈQUE CENTRALE ==================== */}
      {subTab === 'library' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="Rechercher dans la bibliothèque centrale…"
                className="w-full rounded-xl bg-[#0B0816] border border-zinc-800 pl-9 pr-3 py-2 text-xs text-white"
              />
            </div>
            <select
              value={libCategory}
              onChange={(e) =>
                setLibCategory(e.target.value as 'all' | 'interface_reference' | 'brand_asset')
              }
              className="rounded-xl bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
            >
              <option value="all">Toutes catégories</option>
              <option value="interface_reference">Références UI</option>
              <option value="brand_asset">Identité & Logos</option>
            </select>
            <select
              value={libFormat}
              onChange={(e) =>
                setLibFormat(e.target.value as 'all' | 'spec' | 'svg' | 'png' | 'jpeg')
              }
              className="rounded-xl bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
            >
              <option value="all">Tous formats</option>
              <option value="spec">SPEC UI</option>
              <option value="svg">SVG</option>
              <option value="png">PNG</option>
              <option value="jpeg">JPEG</option>
            </select>
          </div>

          {filteredLibrary.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-[#130E24] p-8 text-center text-xs text-zinc-400">
              Aucun élément trouvé dans la bibliothèque centrale des médias et designs.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLibrary.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-3.5 space-y-2.5 flex flex-col"
                >
                  <div className="h-32 rounded-xl bg-[#0B0816] border border-zinc-800 flex items-center justify-center overflow-hidden p-2">
                    {item.previewDataUrl ? (
                      <img
                        src={item.previewDataUrl}
                        alt={item.title}
                        className="max-w-full max-h-full object-contain rounded"
                      />
                    ) : (
                      <Archive className="w-7 h-7 text-zinc-600" />
                    )}
                  </div>
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-white truncate">
                        {item.title}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200 text-[9px] font-bold uppercase">
                        {item.format}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="text-[11px] text-zinc-400 truncate">{item.subtitle}</p>
                    )}
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      <span className="text-[10px] text-zinc-400">v{item.version}</span>
                      <span className="text-[10px] text-zinc-600">·</span>
                      <span className="text-[10px] text-zinc-300">{item.status}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.category === 'interface_reference') {
                        const target = interfaceReferences.find((r) => r.id === item.linkedId);
                        if (target) loadRefIntoForm(target);
                      } else {
                        setSubTab('brand');
                      }
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#241B40] hover:bg-[#322658] text-[11px] font-semibold text-white cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Ouvrir la fiche liée
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: CONFIRM PUBLISH LIVE LOGO ==================== */}
      {publishConfirmAsset && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-[#1DB954]/50 bg-[#130E24] p-5 space-y-4">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#1DB954]" />
              Autoriser la publication en direct ?
            </h3>
            <p className="text-xs text-zinc-300">
              Vous êtes sur le point de publier <strong>« {publishConfirmAsset.title} »</strong>{' '}
              (v{publishConfirmAsset.version}) comme identité officielle de Sonora sur toute la
              plateforme.
            </p>
            {currentPublishedLogo && (
              <div className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
                La version précédente (« {currentPublishedLogo.title} ») sera archivée dans
                l’historique et ne sera pas supprimée.
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPublishConfirmAsset(null)}
                className="px-4 py-2 rounded-xl border border-zinc-700 text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmPublishLive}
                className="px-4 py-2 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-xs font-extrabold text-black cursor-pointer disabled:opacity-50"
              >
                Confirmer et publier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: INTERFACE VERSION HISTORY ==================== */}
      {historyRef && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                Historique des versions — {historyRef.title}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryRef(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {historyRef.versionHistory.length === 0 ? (
              <p className="text-xs text-zinc-400">Aucune version antérieure archivée.</p>
            ) : (
              <div className="space-y-2.5">
                {[...historyRef.versionHistory].reverse().map((snap, idx) => (
                  <div
                    key={`${snap.version}_${idx}`}
                    className="rounded-xl border border-zinc-800 bg-[#0B0816] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-white">Version v{snap.version}</span>
                      <span className="text-zinc-400">
                        {new Date(snap.savedAt).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300">{snap.summary}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-zinc-500">Par {snap.savedByEmail}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRefId(historyRef.id);
                          setRefTitle(historyRef.title);
                          setRefTechDesc(snap.technicalDescription);
                          setRefComponentsText(snap.requiredComponents.join(', '));
                          setRefMobileRules(snap.mobileRules);
                          setRefTabletRules(snap.tabletRules);
                          setRefDesktopRules(snap.desktopRules);
                          if (snap.referenceImageDataUrl) {
                            setRefImageDataUrl(snap.referenceImageDataUrl);
                          }
                          setRefSummaryNote(`Restauration en brouillon depuis la v${snap.version}`);
                          setHistoryRef(null);
                          setSubTab('references');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-purple-500/20 text-purple-200 text-[10px] font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restaurer en brouillon
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL: BRAND VERSION HISTORY ==================== */}
      {historyAsset && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                Historique — {historyAsset.title}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryAsset(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {historyAsset.versionHistory.length === 0 ? (
              <p className="text-xs text-zinc-400">Aucune version antérieure archivée.</p>
            ) : (
              <div className="space-y-2.5">
                {[...historyAsset.versionHistory].reverse().map((snap, idx) => (
                  <div
                    key={`${snap.version}_${idx}`}
                    className="rounded-xl border border-zinc-800 bg-[#0B0816] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-white">
                        Version v{snap.version} ({snap.sourceFormat.toUpperCase()})
                      </span>
                      <span className="text-zinc-400">
                        {new Date(snap.savedAt).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300">{snap.summary}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-zinc-500">Par {snap.savedByEmail}</span>
                      {snap.svgMarkup && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAssetId(historyAsset.id);
                            setAssetKind(historyAsset.kind);
                            setAssetTitle(historyAsset.title);
                            setCustomSvgMarkup(snap.svgMarkup || null);
                            setCustomSourceFormat('svg');
                            setHistoryAsset(null);
                            setSubTab('brand');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-purple-500/20 text-purple-200 text-[10px] font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Charger dans l’éditeur
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
