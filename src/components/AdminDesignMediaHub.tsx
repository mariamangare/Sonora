import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CalendarClock,
  CheckCircle2,
  Crop,
  Download,
  Edit3,
  Film,
  FolderOpen,
  History,
  Image as ImageIcon,
  Info,
  Palette,
  Play,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SonoraAsset, SonoraAssetCategory, SonoraAssetStatus } from '../types';
import {
  SONORA_ASSET_CATEGORIES,
  SONORA_ASSET_STATUS_META,
  formatBytes,
  validateMediaFile,
} from '../data/designMediaPresets';
import { getLocalVideoUrl, saveLocalVideoBlob } from '../utils/mediaStorage';
import { triggerDownload } from '../data/interfaceMediaPresets';
import { SonoraDesignStudioEditor } from './SonoraDesignStudioEditor';

type HubSubTab = 'studio' | 'library' | 'media_center';

interface AdminDesignMediaHubProps {
  currentEmail: string;
  assets: SonoraAsset[];
  onSaveAsset: (asset: Omit<SonoraAsset, 'updatedAt'>, summary: string) => Promise<void>;
  onUpdateAssetStatus: (
    asset: SonoraAsset,
    status: SonoraAssetStatus,
    summary: string
  ) => Promise<void>;
  onDeleteAsset: (asset: SonoraAsset) => Promise<void>;
}

const makeAssetId = () => `ast_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export const AdminDesignMediaHub: React.FC<AdminDesignMediaHubProps> = ({
  currentEmail,
  assets,
  onSaveAsset,
  onUpdateAssetStatus,
  onDeleteAsset,
}) => {
  const [subTab, setSubTab] = useState<HubSubTab>('media_center');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Studio linkage
  const [studioEditAsset, setStudioEditAsset] = useState<SonoraAsset | null>(null);

  // Asset Library filters
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | SonoraAssetCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SonoraAssetStatus>('all');
  const [historyAsset, setHistoryAsset] = useState<SonoraAsset | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);
  const [previewVideoTitle, setPreviewVideoTitle] = useState('');
  const [editingMetaAsset, setEditingMetaAsset] = useState<SonoraAsset | null>(null);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [metaRights, setMetaRights] = useState('');
  const [metaCategory, setMetaCategory] = useState<SonoraAssetCategory>('photo');
  const [metaSchedule, setMetaSchedule] = useState('');

  // Media Center import & preparation state
  const filePickerRef = useRef<HTMLInputElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const [pickedKind, setPickedKind] = useState<'image' | 'video' | null>(null);
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [pickedRawUrl, setPickedRawUrl] = useState<string>('');
  const [mcTitle, setMcTitle] = useState('');
  const [mcDesc, setMcDesc] = useState('');
  const [mcCategory, setMcCategory] = useState<SonoraAssetCategory>('photo');
  const [mcRights, setMcRights] = useState('Propriété Sonora — Droits vérifiés');
  const [mcSchedule, setMcSchedule] = useState('');
  const [replacingAsset, setReplacingAsset] = useState<SonoraAsset | null>(null);

  // Real interactive Crop & Resize controls for images
  const [cropAspect, setCropAspect] = useState<'original' | '1:1' | '16:9' | '9:16' | '3:1'>(
    'original'
  );
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);
  const [targetMaxWidth, setTargetMaxWidth] = useState(1000);

  // Video thumbnail extraction state
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoThumbTime, setVideoThumbTime] = useState(0.5);
  const [capturedThumbUrl, setCapturedThumbUrl] = useState('');

  const notify = (kind: 'ok' | 'err', text: string) => {
    setFeedback({ kind, text });
    window.setTimeout(() => setFeedback(null), 5000);
  };

  const resetMediaCenter = () => {
    if (pickedRawUrl && pickedRawUrl.startsWith('blob:')) {
      URL.revokeObjectURL(pickedRawUrl);
    }
    setPickedKind(null);
    setPickedFile(null);
    setPickedRawUrl('');
    setMcTitle('');
    setMcDesc('');
    setMcCategory('photo');
    setMcSchedule('');
    setCropAspect('original');
    setCropZoom(1);
    setCropOffsetX(0);
    setCropOffsetY(0);
    setCapturedThumbUrl('');
    setReplacingAsset(null);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateMediaFile(file);
    if (validation.error) {
      notify('err', validation.error);
      e.target.value = '';
      return;
    }

    if (pickedRawUrl && pickedRawUrl.startsWith('blob:')) {
      URL.revokeObjectURL(pickedRawUrl);
    }
    const objUrl = URL.createObjectURL(file);
    setPickedKind(validation.kind);
    setPickedFile(file);
    setPickedRawUrl(objUrl);
    setCapturedThumbUrl('');
    if (!replacingAsset) {
      setMcTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 80));
      setMcCategory(validation.kind === 'video' ? 'promo_video' : 'photo');
    }
    notify(
      'ok',
      `${validation.kind === 'video' ? 'Vidéo' : 'Image'} « ${file.name} » (${formatBytes(file.size)}) chargée pour préparation.`
    );
    e.target.value = '';
  };

  const captureVideoFrame = () => {
    const vid = videoElRef.current;
    if (!vid || !vid.videoWidth || !vid.videoHeight) {
      notify('err', 'Attendez le chargement complet de la vidéo avant de capturer.');
      return;
    }
    const w = Math.min(720, vid.videoWidth);
    const h = Math.round((vid.videoHeight * w) / vid.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0, w, h);
    let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    let q = 0.7;
    while (dataUrl.length > 165000 && q > 0.3) {
      dataUrl = canvas.toDataURL('image/jpeg', q);
      q -= 0.1;
    }
    setCapturedThumbUrl(dataUrl);
    notify('ok', `Miniature capturée à ${videoThumbTime.toFixed(1)}s !`);
  };

  const processCroppedImage = async (): Promise<{
    dataUrl: string;
    width: number;
    height: number;
  }> => {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Impossible de lire l’image sélectionnée.'));
      img.src = pickedRawUrl;
    });

    const natW = img.naturalWidth || 800;
    const natH = img.naturalHeight || 600;
    let aspect = natW / natH;
    if (cropAspect === '1:1') aspect = 1;
    if (cropAspect === '16:9') aspect = 16 / 9;
    if (cropAspect === '9:16') aspect = 9 / 16;
    if (cropAspect === '3:1') aspect = 3;

    // Base crop box matching requested aspect ratio
    let srcW = natW;
    let srcH = natH;
    if (natW / natH > aspect) {
      srcW = natH * aspect;
    } else {
      srcH = natW / aspect;
    }

    // Apply zoom
    srcW = srcW / Math.max(1, cropZoom);
    srcH = srcH / Math.max(1, cropZoom);

    // Apply clamped X/Y offsets (-50% to +50%)
    const maxShiftX = (natW - srcW) / 2;
    const maxShiftY = (natH - srcH) / 2;
    const sx = (natW - srcW) / 2 + (cropOffsetX / 50) * maxShiftX;
    const sy = (natH - srcH) / 2 + (cropOffsetY / 50) * maxShiftY;

    const outW = Math.min(targetMaxWidth, Math.round(srcW));
    const outH = Math.max(80, Math.round(outW / aspect));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas indisponible.');
    ctx.fillStyle = '#0B0816';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, sx, sy, srcW, srcH, 0, 0, outW, outH);

    let quality = 0.85;
    let outUrl = canvas.toDataURL('image/jpeg', quality);
    while (outUrl.length > 175000 && quality > 0.3) {
      quality -= 0.1;
      outUrl = canvas.toDataURL('image/jpeg', quality);
    }
    return { dataUrl: outUrl, width: outW, height: outH };
  };

  const handleSavePreparedMedia = async (status: SonoraAssetStatus) => {
    if (!pickedFile || !pickedKind) {
      notify('err', 'Importez d’abord une image ou une vidéo depuis votre appareil.');
      return;
    }
    if (mcTitle.trim().length < 2) {
      notify('err', 'Indiquez un titre (min. 2 caractères).');
      return;
    }

    try {
      setBusy(true);
      const id = replacingAsset ? replacingAsset.id : makeAssetId();
      const nowIso = new Date().toISOString();
      const nextVersion = replacingAsset ? replacingAsset.version + 1 : 1;

      const prevHist = replacingAsset ? [...replacingAsset.versionHistory] : [];
      if (replacingAsset) {
        prevHist.push({
          version: replacingAsset.version,
          savedAt: replacingAsset.importedAt || nowIso,
          savedByEmail: replacingAsset.ownerEmail,
          summary: `Remplacement contrôlé avant v${nextVersion}`,
          fileFormat: replacingAsset.fileFormat,
          fileSizeBytes: replacingAsset.fileSizeBytes,
          storageRef: replacingAsset.storageRef,
          status: replacingAsset.status,
        });
      }

      if (pickedKind === 'image') {
        const processed = await processCroppedImage();
        const approxBytes = Math.round((processed.dataUrl.length * 3) / 4);
        await onSaveAsset(
          {
            id,
            title: mcTitle.trim(),
            description: mcDesc.trim() || undefined,
            category: mcCategory,
            ownerEmail: currentEmail,
            importedAt: nowIso,
            fileFormat: 'image/jpeg',
            fileSizeBytes: approxBytes,
            width: processed.width,
            height: processed.height,
            version: nextVersion,
            usageRights: mcRights.trim() || 'Propriété Sonora',
            storageRef: `firestore://sonoraAssets/${id}`,
            previewDataUrl: processed.dataUrl,
            scheduledPublishAt: mcSchedule || undefined,
            status,
            versionHistory: prevHist.slice(-15),
          },
          replacingAsset
            ? `Remplacement contrôlé v${nextVersion} (recadré ${processed.width}×${processed.height})`
            : `Import média depuis appareil (${processed.width}×${processed.height})`
        );
      } else {
        // Real video storage in IndexedDB + real captured thumbnail in Firestore
        let thumb = capturedThumbUrl;
        if (!thumb && videoElRef.current?.videoWidth) {
          captureVideoFrame();
          const vid = videoElRef.current;
          const canvas = document.createElement('canvas');
          canvas.width = Math.min(640, vid.videoWidth);
          canvas.height = Math.round((vid.videoHeight * canvas.width) / vid.videoWidth);
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(vid, 0, 0, canvas.width, canvas.height);
          thumb = canvas.toDataURL('image/jpeg', 0.72);
        }
        if (!thumb) {
          throw new Error('Cliquez d’abord sur « Capturer la miniature vidéo ».');
        }
        const videoKey = `media_vid_${id}_v${nextVersion}`;
        await saveLocalVideoBlob(videoKey, pickedFile);

        await onSaveAsset(
          {
            id,
            title: mcTitle.trim(),
            description: mcDesc.trim() || undefined,
            category: mcCategory,
            ownerEmail: currentEmail,
            importedAt: nowIso,
            fileFormat: pickedFile.type || 'video/mp4',
            fileSizeBytes: pickedFile.size,
            version: nextVersion,
            usageRights: mcRights.trim() || 'Propriété Sonora',
            storageRef: `indexeddb://sonora_media_store/videos/${videoKey}`,
            localVideoKey: videoKey,
            previewDataUrl: thumb,
            scheduledPublishAt: mcSchedule || undefined,
            status,
            versionHistory: prevHist.slice(-15),
          },
          replacingAsset
            ? `Vidéo remplacée v${nextVersion} (${formatBytes(pickedFile.size)})`
            : `Vidéo importée (${formatBytes(pickedFile.size)}) + miniature extraite`
        );
      }

      notify(
        'ok',
        replacingAsset
          ? `Nouvelle version v${nextVersion} enregistrée dans SONORA_ASSET_LIBRARY.`
          : `Média « ${mcTitle} » enregistré et disponible dans le Design Studio !`
      );
      resetMediaCenter();
      setSubTab('library');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur préparation média.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMetaEdit = async () => {
    if (!editingMetaAsset) return;
    try {
      setBusy(true);
      const nextVersion = editingMetaAsset.version + 1;
      const nowIso = new Date().toISOString();
      const prevHist = [
        ...editingMetaAsset.versionHistory,
        {
          version: editingMetaAsset.version,
          savedAt: editingMetaAsset.importedAt || nowIso,
          savedByEmail: editingMetaAsset.ownerEmail,
          summary: `Métadonnées avant v${nextVersion}`,
          fileFormat: editingMetaAsset.fileFormat,
          fileSizeBytes: editingMetaAsset.fileSizeBytes,
          storageRef: editingMetaAsset.storageRef,
          status: editingMetaAsset.status,
        },
      ].slice(-15);

      await onSaveAsset(
        {
          ...editingMetaAsset,
          title: metaTitle.trim() || editingMetaAsset.title,
          description: metaDesc.trim() || undefined,
          category: metaCategory,
          usageRights: metaRights.trim() || editingMetaAsset.usageRights,
          scheduledPublishAt: metaSchedule || undefined,
          version: nextVersion,
          versionHistory: prevHist,
        },
        `Mise à jour des métadonnées → v${nextVersion}`
      );
      setEditingMetaAsset(null);
      notify('ok', `Ressource mise à jour (v${nextVersion}).`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erreur mise à jour.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenVideoPreview = async (asset: SonoraAsset) => {
    if (!asset.localVideoKey) {
      notify('err', 'Vidéo stockée uniquement sur l’appareil d’origine.');
      return;
    }
    const url = await getLocalVideoUrl(asset.localVideoKey);
    if (!url) {
      notify(
        'err',
        'Ce fichier vidéo se trouve dans le stockage local de l’appareil ayant effectué l’import.'
      );
      return;
    }
    setPreviewVideoTitle(asset.title);
    setPreviewVideoUrl(url);
  };

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (catFilter !== 'all' && a.category !== catFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        (a.description || '').toLowerCase().includes(q) ||
        a.usageRights.toLowerCase().includes(q)
      );
    });
  }, [assets, catFilter, search, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Unified Header */}
      <div className="rounded-2xl border border-[#2C214A] bg-gradient-to-br from-[#17102E] via-[#130E24] to-[#0B2219] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              SON-DESIGN-ASSET-004 · Spécification en attente de validation du fondateur
            </div>
            <h2 className="text-xl md:text-2xl font-extrabold text-white">
              Atelier Graphique & Bibliothèque Centrale des Médias
            </h2>
            <p className="text-xs text-zinc-300 max-w-2xl">
              Importez vos photos depuis la galerie du téléphone ou l’ordinateur, recadrez-les,
              générez des miniatures vidéo, créez des visuels dans les 9 éditeurs spécialisés et
              gérez chaque ressource avec identifiant unique, droits et historique des versions.
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-black/30 border border-zinc-800">
              <div className="text-[10px] text-zinc-400">Ressources</div>
              <div className="font-bold text-white">{assets.length}</div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-black/30 border border-zinc-800">
              <div className="text-[10px] text-zinc-400">Publiées</div>
              <div className="font-bold text-[#1ed760]">
                {assets.filter((a) => a.status === 'published').length}
              </div>
            </div>
          </div>
        </div>

        {/* 3 Connected Module Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'media_center' as HubSubTab, label: 'SONORA_MEDIA_CENTER (Import & Préparation)', icon: Upload },
            { id: 'studio' as HubSubTab, label: 'SONORA_DESIGN_STUDIO (9 Éditeurs)', icon: Palette },
            { id: 'library' as HubSubTab, label: `SONORA_ASSET_LIBRARY (${assets.length})`, icon: FolderOpen },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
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

      {/* ==================== 1. SONORA_MEDIA_CENTER ==================== */}
      {subTab === 'media_center' && (
        <div className="space-y-4">
          {/* Transparent Infrastructure & Security Notice */}
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 flex items-start gap-2.5 text-[11px] text-sky-100">
            <Info className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
            <div>
              <strong>Capacités réelles de stockage & sécurité :</strong> les images importées sont
              vérifiées (type & taille), recadrées, optimisées (≤ 175 Ko) et sauvegardées de façon
              sécurisée dans Firestore (accès privé administrateur tant que non publiées). Pour les{' '}
              <strong>vidéos promotionnelles</strong> (≤ 150 Mo), le fichier binaire est stocké
              localement dans IndexedDB de cet appareil pour lecture immédiate, tandis que la
              miniature capturée, les droits et la planification sont synchronisés dans Firestore.
            </div>
          </div>

          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  {replacingAsset
                    ? `Remplacement contrôlé : ${replacingAsset.title} (nouvelle v${replacingAsset.version + 1})`
                    : 'Importer depuis la galerie du téléphone ou l’ordinateur'}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Formats autorisés : JPG, PNG, WebP, SVG (max 18 Mo) · MP4, WebM, MOV (max 150 Mo).
                </p>
              </div>
              <div className="flex gap-2">
                {replacingAsset && (
                  <button
                    type="button"
                    onClick={resetMediaCenter}
                    className="px-3 py-1.5 rounded-lg border border-zinc-700 text-xs text-zinc-300 cursor-pointer"
                  >
                    Annuler remplacement
                  </button>
                )}
                <input
                  ref={filePickerRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => filePickerRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-xs font-extrabold text-black cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Ouvrir galerie / fichiers
                </button>
              </div>
            </div>

            {pickedKind && pickedRawUrl && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-3 border-t border-zinc-800/80">
                {/* Preview & Crop / Video Thumbnail */}
                <div className="lg:col-span-6 space-y-3">
                  {pickedKind === 'image' ? (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-zinc-800 bg-[#0B0816] h-64 overflow-hidden flex items-center justify-center relative">
                        <img
                          src={pickedRawUrl}
                          alt="Prévisualisation import"
                          style={{
                            transform: `scale(${cropZoom}) translate(${cropOffsetX}%, ${cropOffsetY}%)`,
                          }}
                          className="max-h-full max-w-full object-contain transition-transform"
                        />
                      </div>
                      <div className="rounded-xl bg-[#0B0816] border border-zinc-800 p-3 space-y-2.5 text-[11px]">
                        <div className="flex items-center gap-1.5 font-bold text-purple-200">
                          <Crop className="w-3.5 h-3.5 text-[#1DB954]" />
                          Recadrage & redimensionnement
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(['original', '1:1', '16:9', '9:16', '3:1'] as const).map((asp) => (
                            <button
                              key={asp}
                              type="button"
                              onClick={() => setCropAspect(asp)}
                              className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                                cropAspect === asp
                                  ? 'bg-[#1DB954] text-black border-[#1DB954]'
                                  : 'bg-[#130E24] text-zinc-300 border-zinc-700'
                              }`}
                            >
                              {asp === 'original' ? 'Original' : asp}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <label className="space-y-0.5">
                            <span className="text-zinc-400">Zoom {cropZoom.toFixed(1)}×</span>
                            <input
                              type="range"
                              min={1}
                              max={3}
                              step={0.1}
                              value={cropZoom}
                              onChange={(e) => setCropZoom(Number(e.target.value))}
                              className="w-full accent-[#1DB954]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-zinc-400">Décalage X</span>
                            <input
                              type="range"
                              min={-50}
                              max={50}
                              value={cropOffsetX}
                              onChange={(e) => setCropOffsetX(Number(e.target.value))}
                              className="w-full accent-[#1DB954]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-zinc-400">Décalage Y</span>
                            <input
                              type="range"
                              min={-50}
                              max={50}
                              value={cropOffsetY}
                              onChange={(e) => setCropOffsetY(Number(e.target.value))}
                              className="w-full accent-[#1DB954]"
                            />
                          </label>
                        </div>
                        <label className="flex items-center justify-between gap-3 text-zinc-300">
                          <span>Largeur cible max</span>
                          <select
                            value={targetMaxWidth}
                            onChange={(e) => setTargetMaxWidth(Number(e.target.value))}
                            className="rounded bg-[#130E24] border border-zinc-700 px-2 py-1 text-white"
                          >
                            <option value={512}>512 px (Icône / Avatar)</option>
                            <option value={800}>800 px (Pochette)</option>
                            <option value={1000}>1000 px (Standard HD)</option>
                            <option value={1280}>1280 px (Bannière)</option>
                          </select>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <video
                        ref={videoElRef}
                        src={pickedRawUrl}
                        controls
                        onLoadedMetadata={(e) => setVideoDuration(e.currentTarget.duration || 0)}
                        className="w-full max-h-60 rounded-xl border border-zinc-800 bg-black"
                      />
                      <div className="rounded-xl bg-[#0B0816] border border-zinc-800 p-3 space-y-2 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-purple-200 flex items-center gap-1.5">
                            <Film className="w-3.5 h-3.5 text-[#1DB954]" />
                            Extraction miniature vidéo ({videoThumbTime.toFixed(1)}s)
                          </span>
                          <button
                            type="button"
                            onClick={captureVideoFrame}
                            className="px-3 py-1 rounded bg-[#1DB954] text-black font-bold cursor-pointer"
                          >
                            Capturer la miniature vidéo
                          </button>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0.5, videoDuration)}
                          step={0.1}
                          value={videoThumbTime}
                          onChange={(e) => {
                            const t = Number(e.target.value);
                            setVideoThumbTime(t);
                            if (videoElRef.current) videoElRef.current.currentTime = t;
                          }}
                          className="w-full accent-[#1DB954]"
                        />
                        {capturedThumbUrl && (
                          <img
                            src={capturedThumbUrl}
                            alt="Miniature capturée"
                            className="h-24 rounded-lg border border-emerald-500/40 object-cover"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Metadata & Save */}
                <div className="lg:col-span-6 space-y-3 text-xs">
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">Titre</label>
                    <input
                      value={mcTitle}
                      onChange={(e) => setMcTitle(e.target.value)}
                      className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-zinc-400">Catégorie</label>
                      <select
                        value={mcCategory}
                        onChange={(e) => setMcCategory(e.target.value as SonoraAssetCategory)}
                        className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
                      >
                        {SONORA_ASSET_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        Publication programmée
                      </label>
                      <input
                        type="datetime-local"
                        value={mcSchedule}
                        onChange={(e) => setMcSchedule(e.target.value)}
                        className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">
                      Droits d’utilisation
                    </label>
                    <input
                      value={mcRights}
                      onChange={(e) => setMcRights(e.target.value)}
                      className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400">Description</label>
                    <textarea
                      rows={2}
                      value={mcDesc}
                      onChange={(e) => setMcDesc(e.target.value)}
                      placeholder="Contexte, usage prévu, campagne ou artiste associé…"
                      className="mt-1 w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
                    />
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-zinc-800">
                    <button
                      type="button"
                      onClick={resetMediaCenter}
                      className="px-4 py-2 rounded-xl border border-zinc-700 text-zinc-300 font-semibold cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSavePreparedMedia('draft')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Enregistrer brouillon
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSavePreparedMedia('pending_approval')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-black font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Sauvegarder & soumettre
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 2. SONORA_DESIGN_STUDIO ==================== */}
      {subTab === 'studio' && (
        <SonoraDesignStudioEditor
          currentEmail={currentEmail}
          assets={assets}
          initialAssetToEdit={studioEditAsset}
          onClearEditAsset={() => setStudioEditAsset(null)}
          onSaveCreation={onSaveAsset}
          onNotify={notify}
        />
      )}

      {/* ==================== 3. SONORA_ASSET_LIBRARY ==================== */}
      {subTab === 'library' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par titre, asset_id, droits…"
                className="w-full rounded-xl bg-[#0B0816] border border-zinc-800 pl-9 pr-3 py-2 text-xs text-white"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'all' | SonoraAssetCategory)}
              className="rounded-xl bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
            >
              <option value="all">Toutes catégories (11)</option>
              {SONORA_ASSET_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | SonoraAssetStatus)}
              className="rounded-xl bg-[#0B0816] border border-zinc-800 px-3 py-2 text-xs text-white"
            >
              <option value="all">Tous statuts</option>
              {Object.entries(SONORA_ASSET_STATUS_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-[#130E24] p-10 text-center text-xs text-zinc-400 space-y-2">
              <ImageIcon className="w-8 h-8 mx-auto text-zinc-600" />
              <p>Aucune ressource trouvée. Importez un média ou créez un visuel dans le Studio.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAssets.map((a) => {
                const st = SONORA_ASSET_STATUS_META[a.status];
                const catLabel =
                  SONORA_ASSET_CATEGORIES.find((c) => c.id === a.category)?.label || a.category;
                return (
                  <div
                    key={a.id}
                    className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-3.5 space-y-3 flex flex-col"
                  >
                    <div className="relative h-40 rounded-xl bg-[#0B0816] border border-zinc-800 overflow-hidden flex items-center justify-center">
                      <img
                        src={a.previewDataUrl}
                        alt={a.title}
                        className="w-full h-full object-cover"
                      />
                      {a.localVideoKey && (
                        <button
                          type="button"
                          onClick={() => handleOpenVideoPreview(a)}
                          className="absolute inset-0 bg-black/45 hover:bg-black/60 flex items-center justify-center cursor-pointer"
                        >
                          <span className="w-11 h-11 rounded-full bg-[#1DB954] text-black flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 fill-black ml-0.5" />
                          </span>
                        </button>
                      )}
                      <span
                        className={`absolute top-2 right-2 px-2 py-0.5 rounded border text-[9px] font-bold ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                    </div>

                    <div className="space-y-1 flex-1 text-[11px]">
                      <div className="font-extrabold text-white text-xs truncate">{a.title}</div>
                      <div className="text-purple-200 text-[10px]">
                        {catLabel} · v{a.version} · {a.fileFormat} · {formatBytes(a.fileSizeBytes)}
                      </div>
                      <div className="text-zinc-500 font-mono text-[9px] truncate">
                        asset_id : {a.id}
                      </div>
                      <div className="text-zinc-400 text-[10px] truncate">
                        Droits : {a.usageRights}
                      </div>
                      <div className="text-zinc-500 text-[9px] truncate">
                        {a.ownerEmail} · {new Date(a.importedAt).toLocaleDateString('fr-FR')}
                      </div>
                      {a.scheduledPublishAt && (
                        <div className="text-amber-300 text-[10px] flex items-center gap-1">
                          <CalendarClock className="w-3 h-3" />
                          Programmé : {new Date(a.scheduledPublishAt).toLocaleString('fr-FR')}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => {
                          setStudioEditAsset(a);
                          setSubTab('studio');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1E1638] hover:bg-[#2B204A] text-[10px] font-bold text-purple-100 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        Ouvrir Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMetaAsset(a);
                          setMetaTitle(a.title);
                          setMetaDesc(a.description || '');
                          setMetaRights(a.usageRights);
                          setMetaCategory(a.category);
                          setMetaSchedule(a.scheduledPublishAt || '');
                        }}
                        className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                        title="Modifier métadonnées (nouvelle version)"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplacingAsset(a);
                          setMcTitle(a.title);
                          setMcCategory(a.category);
                          setMcRights(a.usageRights);
                          setSubTab('media_center');
                        }}
                        className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                        title="Remplacer le fichier (contrôlé)"
                      >
                        <Upload className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerDownload(a.previewDataUrl, `${a.id}-v${a.version}.jpg`)}
                        className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                        title="Télécharger aperçu"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryAsset(a)}
                        className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200 cursor-pointer"
                        title="Historique des versions"
                      >
                        <History className="w-3 h-3" />
                        {a.versionHistory.length}
                      </button>
                      {a.status !== 'published' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateAssetStatus(a, 'published', 'Publication validée par le fondateur')
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1DB954] text-black text-[10px] font-extrabold cursor-pointer"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Publier
                        </button>
                      )}
                      {a.status !== 'archived' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateAssetStatus(a, 'archived', 'Archivage de la ressource')
                          }
                          className="p-1.5 rounded bg-purple-500/20 text-purple-200 cursor-pointer"
                          title="Archiver"
                        >
                          <Archive className="w-3 h-3" />
                        </button>
                      )}
                      {a.status !== 'published' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDeleteAsset(a)}
                          className="p-1.5 rounded bg-rose-500/20 text-rose-300 cursor-pointer ml-auto"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Metadata edit (creates new version) */}
      {editingMetaAsset && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                Modifier métadonnées (créera v{editingMetaAsset.version + 1})
              </h3>
              <button
                type="button"
                onClick={() => setEditingMetaAsset(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="Titre"
              className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
            />
            <select
              value={metaCategory}
              onChange={(e) => setMetaCategory(e.target.value as SonoraAssetCategory)}
              className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
            >
              {SONORA_ASSET_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              value={metaRights}
              onChange={(e) => setMetaRights(e.target.value)}
              placeholder="Droits d’utilisation"
              className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
            />
            <input
              type="datetime-local"
              value={metaSchedule}
              onChange={(e) => setMetaSchedule(e.target.value)}
              className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
            />
            <textarea
              rows={2}
              value={metaDesc}
              onChange={(e) => setMetaDesc(e.target.value)}
              placeholder="Description"
              className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-2 text-white"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMetaAsset(null)}
                className="px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-300 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveMetaEdit}
                className="px-4 py-1.5 rounded-lg bg-[#1DB954] text-black font-extrabold cursor-pointer"
              >
                Sauvegarder v{editingMetaAsset.version + 1}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Version history & restore */}
      {historyAsset && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-3 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                Historique — {historyAsset.title} ({historyAsset.id})
              </h3>
              <button
                type="button"
                onClick={() => setHistoryAsset(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-[10px] font-mono text-zinc-400 break-all">
              Stockage : {historyAsset.storageRef}
            </div>
            {historyAsset.versionHistory.length === 0 ? (
              <p className="text-xs text-zinc-400">Aucune version antérieure.</p>
            ) : (
              <div className="space-y-2">
                {[...historyAsset.versionHistory].reverse().map((v, i) => (
                  <div
                    key={`${v.version}_${i}`}
                    className="rounded-xl border border-zinc-800 bg-[#0B0816] p-3 space-y-1 text-[11px]"
                  >
                    <div className="flex justify-between">
                      <span className="font-bold text-white">
                        v{v.version} ({v.fileFormat})
                      </span>
                      <span className="text-zinc-400">
                        {new Date(v.savedAt).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    <p className="text-zinc-300">{v.summary}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-zinc-500">
                        {v.savedByEmail} · {formatBytes(v.fileSizeBytes)}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateAssetStatus(
                            historyAsset,
                            'draft',
                            `Restauration logique depuis v${v.version}`
                          );
                          setHistoryAsset(null);
                          notify('ok', `Version v${v.version} marquée en brouillon pour révision.`);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 text-[10px] font-semibold cursor-pointer"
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

      {/* Modal: Local video playback */}
      {previewVideoUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-xl w-full rounded-2xl border border-[#2B204A] bg-[#130E24] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">{previewVideoTitle}</span>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(previewVideoUrl);
                  setPreviewVideoUrl(null);
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <video src={previewVideoUrl} controls autoPlay className="w-full rounded-xl bg-black" />
          </div>
        </div>
      )}
    </div>
  );
};
