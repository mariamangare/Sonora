import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  ImagePlus,
  Lock,
  Redo2,
  Save,
  Send,
  Square,
  Star,
  Trash2,
  Type,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import {
  SonoraAsset,
  SonoraAssetCategory,
  SonoraAssetStatus,
  SonoraEditorKind,
} from '../types';
import {
  SPECIALIZED_EDITORS,
  STUDIO_FONTS,
  StudioLayer,
  StudioScene,
} from '../data/designMediaPresets';
import { compressImageFileToDataUrl, triggerDownload } from '../data/interfaceMediaPresets';

interface SonoraDesignStudioEditorProps {
  currentEmail: string;
  assets: SonoraAsset[];
  initialAssetToEdit?: SonoraAsset | null;
  onClearEditAsset?: () => void;
  onSaveCreation: (
    payload: Omit<SonoraAsset, 'updatedAt'>,
    summary: string
  ) => Promise<void>;
  onNotify: (kind: 'ok' | 'err', msg: string) => void;
}

const makeLayerId = () => `ly_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const makeAssetId = () => `ast_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export const SonoraDesignStudioEditor: React.FC<SonoraDesignStudioEditorProps> = ({
  currentEmail,
  assets,
  initialAssetToEdit,
  onClearEditAsset,
  onSaveCreation,
  onNotify,
}) => {
  const [editorKind, setEditorKind] = useState<SonoraEditorKind>('BannerEditor');
  const activeEditor = useMemo(
    () => SPECIALIZED_EDITORS.find((e) => e.kind === editorKind) || SPECIALIZED_EDITORS[1],
    [editorKind]
  );

  const [creationTitle, setCreationTitle] = useState('Création Banner Sonora');
  const [usageRights, setUsageRights] = useState('Propriété Sonora — Usage plateforme');
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [editingBaseAsset, setEditingBaseAsset] = useState<SonoraAsset | null>(null);

  const [scene, setScene] = useState<StudioScene>(() =>
    JSON.parse(JSON.stringify(activeEditor.defaultScene))
  );
  const [past, setPast] = useState<StudioScene[]>([]);
  const [future, setFuture] = useState<StudioScene[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragStateRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Commit history helper for genuine Undo/Redo
  const commitScene = useCallback(
    (next: StudioScene, recordHistory = true) => {
      if (recordHistory) {
        setPast((p) => [...p.slice(-24), JSON.parse(JSON.stringify(scene))]);
        setFuture([]);
      }
      setScene(next);
    },
    [scene]
  );

  const handleUndo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [JSON.parse(JSON.stringify(scene)), ...f.slice(0, 24)]);
    setScene(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-24), JSON.parse(JSON.stringify(scene))]);
    setScene(next);
  };

  // Load an existing asset back into the studio for re-editing
  useEffect(() => {
    if (!initialAssetToEdit) return;
    if (initialAssetToEdit.editorKind) {
      setEditorKind(initialAssetToEdit.editorKind);
    }
    setEditingAssetId(initialAssetToEdit.id);
    setEditingBaseAsset(initialAssetToEdit);
    setCreationTitle(initialAssetToEdit.title);
    setUsageRights(initialAssetToEdit.usageRights);

    if (initialAssetToEdit.designSceneJson) {
      try {
        const parsed = JSON.parse(initialAssetToEdit.designSceneJson) as StudioScene;
        if (parsed && Array.isArray(parsed.layers)) {
          setScene(parsed);
          setPast([]);
          setFuture([]);
          setSelectedId(parsed.layers[0]?.id || null);
          return;
        }
      } catch {
        // Fallback to inserting preview as image layer
      }
    }
    const ed =
      SPECIALIZED_EDITORS.find((e) => e.kind === initialAssetToEdit.editorKind) ||
      SPECIALIZED_EDITORS[1];
    const fallbackScene: StudioScene = {
      bgColor: '#0B0816',
      layers: [
        {
          id: makeLayerId(),
          name: initialAssetToEdit.title,
          kind: 'image',
          x: 0,
          y: 0,
          w: ed.width,
          h: ed.height,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          imageSrc: initialAssetToEdit.previewDataUrl,
          assetId: initialAssetToEdit.id,
          visible: true,
          locked: false,
        },
      ],
    };
    setScene(fallbackScene);
    setPast([]);
    setFuture([]);
    setSelectedId(fallbackScene.layers[0].id);
  }, [initialAssetToEdit]);

  const handleSwitchEditor = (kind: SonoraEditorKind) => {
    const ed = SPECIALIZED_EDITORS.find((e) => e.kind === kind);
    if (!ed) return;
    setEditorKind(kind);
    setEditingAssetId(null);
    setEditingBaseAsset(null);
    onClearEditAsset?.();
    setCreationTitle(`Création ${ed.label.replace('Editor', '')} Sonora`);
    const cloned: StudioScene = JSON.parse(JSON.stringify(ed.defaultScene));
    setScene(cloned);
    setPast([]);
    setFuture([]);
    setSelectedId(cloned.layers[0]?.id || null);
  };

  // Real canvas rendering loop
  const renderCanvas = useCallback(
    (showSelectionOutline = true) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = activeEditor.width;
      const H = activeEditor.height;
      canvas.width = W;
      canvas.height = H;

      // Background gradient or solid
      if (scene.bgGradientTo) {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, scene.bgColor);
        g.addColorStop(1, scene.bgGradientTo);
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = scene.bgColor;
      }
      ctx.fillRect(0, 0, W, H);

      // Draw each visible layer
      for (const layer of scene.layers) {
        if (!layer.visible) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
        const cx = layer.x + layer.w / 2;
        const cy = layer.y + layer.h / 2;
        if (layer.rotation) {
          ctx.translate(cx, cy);
          ctx.rotate((layer.rotation * Math.PI) / 180);
          ctx.translate(-cx, -cy);
        }

        if (layer.kind === 'rect') {
          drawRoundedRect(ctx, layer.x, layer.y, layer.w, layer.h, layer.radius ?? 16);
          ctx.fillStyle = layer.color;
          ctx.fill();
        } else if (layer.kind === 'circle') {
          ctx.beginPath();
          ctx.ellipse(cx, cy, layer.w / 2, layer.h / 2, 0, 0, Math.PI * 2);
          ctx.fillStyle = layer.color;
          ctx.fill();
        } else if (layer.kind === 'star') {
          drawStar(ctx, cx, cy, Math.min(layer.w, layer.h) / 2, Math.min(layer.w, layer.h) / 4.4);
          ctx.fillStyle = layer.color;
          ctx.fill();
        } else if (layer.kind === 'text') {
          const weight = layer.fontWeight || 'bold';
          const size = layer.fontSize || 32;
          const family = layer.fontFamily || 'system-ui, -apple-system, sans-serif';
          ctx.font = `${weight} ${size}px ${family}`;
          ctx.fillStyle = layer.color;
          ctx.textBaseline = 'top';
          const lines = (layer.text || '').split('\n');
          lines.forEach((line, idx) => {
            ctx.fillText(line, layer.x, layer.y + idx * size * 1.18, layer.w);
          });
        } else if (layer.kind === 'image' && layer.imageSrc) {
          const cached = imageCacheRef.current.get(layer.imageSrc);
          if (cached && cached.complete) {
            ctx.drawImage(cached, layer.x, layer.y, layer.w, layer.h);
          } else {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              imageCacheRef.current.set(layer.imageSrc!, img);
              renderCanvas(showSelectionOutline);
            };
            img.src = layer.imageSrc;
          }
        }
        ctx.restore();
      }

      // Selection bounding outline
      if (showSelectionOutline && selectedId) {
        const sel = scene.layers.find((l) => l.id === selectedId);
        if (sel && sel.visible) {
          ctx.save();
          ctx.strokeStyle = '#1DB954';
          ctx.lineWidth = Math.max(2, Math.round(W / 320));
          ctx.setLineDash([8, 6]);
          ctx.strokeRect(sel.x, sel.y, sel.w, sel.h);
          ctx.restore();
        }
      }
    },
    [activeEditor.height, activeEditor.width, scene, selectedId]
  );

  useEffect(() => {
    renderCanvas(true);
  }, [renderCanvas]);

  const selectedLayer = useMemo(
    () => scene.layers.find((l) => l.id === selectedId) || null,
    [scene.layers, selectedId]
  );

  // Canvas pointer drag interactions
  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * activeEditor.width,
      y: ((e.clientY - rect.top) / rect.height) * activeEditor.height,
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    for (let i = scene.layers.length - 1; i >= 0; i -= 1) {
      const l = scene.layers[i];
      if (!l.visible) continue;
      if (pt.x >= l.x && pt.x <= l.x + l.w && pt.y >= l.y && pt.y <= l.y + l.h) {
        setSelectedId(l.id);
        if (!l.locked) {
          dragStateRef.current = {
            id: l.id,
            startX: pt.x,
            startY: pt.y,
            origX: l.x,
            origY: l.y,
          };
        }
        return;
      }
    }
    setSelectedId(null);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const pt = getCanvasPoint(e);
    const dx = Math.round(pt.x - drag.startX);
    const dy = Math.round(pt.y - drag.startY);
    setScene((prev) => ({
      ...prev,
      layers: prev.layers.map((l) =>
        l.id === drag.id ? { ...l, x: drag.origX + dx, y: drag.origY + dy } : l
      ),
    }));
  };

  const handleCanvasMouseUp = () => {
    if (dragStateRef.current) {
      dragStateRef.current = null;
    }
  };

  // Layer creation & editing tools
  const addTextLayer = () => {
    const l: StudioLayer = {
      id: makeLayerId(),
      name: 'Texte',
      kind: 'text',
      x: Math.round(activeEditor.width * 0.15),
      y: Math.round(activeEditor.height * 0.4),
      w: Math.round(activeEditor.width * 0.6),
      h: 64,
      rotation: 0,
      opacity: 1,
      color: '#FFFFFF',
      text: 'Nouveau texte',
      fontSize: 36,
      fontFamily: STUDIO_FONTS[0],
      fontWeight: 'bold',
      visible: true,
      locked: false,
    };
    commitScene({ ...scene, layers: [...scene.layers, l] });
    setSelectedId(l.id);
  };

  const addShapeLayer = (kind: 'rect' | 'circle' | 'star') => {
    const size = Math.round(Math.min(activeEditor.width, activeEditor.height) * 0.28);
    const l: StudioLayer = {
      id: makeLayerId(),
      name: kind === 'rect' ? 'Rectangle' : kind === 'circle' ? 'Cercle' : 'Étoile',
      kind,
      x: Math.round((activeEditor.width - size) / 2),
      y: Math.round((activeEditor.height - size) / 2),
      w: size,
      h: size,
      rotation: 0,
      opacity: 0.95,
      color: kind === 'star' ? '#FFB800' : kind === 'circle' ? '#8B2DF5' : '#1DB954',
      radius: 18,
      visible: true,
      locked: false,
    };
    commitScene({ ...scene, layers: [...scene.layers, l] });
    setSelectedId(l.id);
  };

  const handleImportDeviceImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 700, 75000, 'image/jpeg');
      const size = Math.round(Math.min(activeEditor.width, activeEditor.height) * 0.55);
      const l: StudioLayer = {
        id: makeLayerId(),
        name: file.name.slice(0, 24),
        kind: 'image',
        x: Math.round((activeEditor.width - size) / 2),
        y: Math.round((activeEditor.height - size) / 2),
        w: size,
        h: size,
        rotation: 0,
        opacity: 1,
        color: '#FFFFFF',
        imageSrc: dataUrl,
        visible: true,
        locked: false,
      };
      commitScene({ ...scene, layers: [...scene.layers, l] });
      setSelectedId(l.id);
      onNotify('ok', `Image « ${file.name} » insérée dans le canevas.`);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Erreur import image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleInsertFromLibrary = (asset: SonoraAsset) => {
    if (!asset.previewDataUrl) return;
    const size = Math.round(Math.min(activeEditor.width, activeEditor.height) * 0.55);
    const l: StudioLayer = {
      id: makeLayerId(),
      name: asset.title.slice(0, 24),
      kind: 'image',
      x: Math.round((activeEditor.width - size) / 2),
      y: Math.round((activeEditor.height - size) / 2),
      w: size,
      h: size,
      rotation: 0,
      opacity: 1,
      color: '#FFFFFF',
      imageSrc: asset.previewDataUrl,
      assetId: asset.id,
      visible: true,
      locked: false,
    };
    commitScene({ ...scene, layers: [...scene.layers, l] });
    setSelectedId(l.id);
    setPickerOpen(false);
    onNotify('ok', `Ressource « ${asset.title} » réutilisée sans nouvel import !`);
  };

  const updateSelected = (patch: Partial<StudioLayer>) => {
    if (!selectedId) return;
    commitScene({
      ...scene,
      layers: scene.layers.map((l) => (l.id === selectedId ? { ...l, ...patch } : l)),
    });
  };

  const alignSelected = (pos: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => {
    if (!selectedLayer) return;
    const patch: Partial<StudioLayer> = {};
    if (pos === 'left') patch.x = 24;
    if (pos === 'centerX') patch.x = Math.round((activeEditor.width - selectedLayer.w) / 2);
    if (pos === 'right') patch.x = activeEditor.width - selectedLayer.w - 24;
    if (pos === 'top') patch.y = 24;
    if (pos === 'centerY') patch.y = Math.round((activeEditor.height - selectedLayer.h) / 2);
    if (pos === 'bottom') patch.y = activeEditor.height - selectedLayer.h - 24;
    updateSelected(patch);
  };

  const duplicateSelected = () => {
    if (!selectedLayer) return;
    const copy: StudioLayer = {
      ...selectedLayer,
      id: makeLayerId(),
      name: `${selectedLayer.name} (copie)`,
      x: selectedLayer.x + 24,
      y: selectedLayer.y + 24,
    };
    commitScene({ ...scene, layers: [...scene.layers, copy] });
    setSelectedId(copy.id);
  };

  const moveLayerOrder = (id: string, dir: 'up' | 'down') => {
    const idx = scene.layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const target = dir === 'up' ? idx + 1 : idx - 1;
    if (target < 0 || target >= scene.layers.length) return;
    const next = [...scene.layers];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    commitScene({ ...scene, layers: next });
  };

  const deleteLayer = (id: string) => {
    commitScene({ ...scene, layers: scene.layers.filter((l) => l.id !== id) });
    if (selectedId === id) setSelectedId(null);
  };

  const exportCanvasImage = (format: 'png' | 'jpeg') => {
    renderCanvas(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(mime, 0.92);
    const slug = creationTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    triggerDownload(dataUrl, `${slug || 'sonora-design'}.${format === 'png' ? 'png' : 'jpg'}`);
    renderCanvas(true);
    onNotify('ok', `Création exportée en ${format.toUpperCase()}.`);
  };

  const handleSaveToAssetLibrary = async (status: SonoraAssetStatus) => {
    if (creationTitle.trim().length < 2) {
      onNotify('err', 'Indiquez un titre avant d’enregistrer.');
      return;
    }
    try {
      setSaving(true);
      renderCanvas(false);
      const canvas = canvasRef.current;
      if (!canvas) throw new Error('Canevas indisponible.');
      let previewUrl = canvas.toDataURL('image/jpeg', 0.85);
      let q = 0.75;
      while (previewUrl.length > 175000 && q > 0.3) {
        previewUrl = canvas.toDataURL('image/jpeg', q);
        q -= 0.1;
      }
      renderCanvas(true);

      // Keep designSceneJson compact for Firestore rules (<= 90KB)
      let sceneJson = JSON.stringify(scene);
      if (sceneJson.length > 88000) {
        const lightweight: StudioScene = {
          ...scene,
          layers: scene.layers.map((l) =>
            l.kind === 'image' && l.imageSrc && l.imageSrc.length > 15000
              ? { ...l, imageSrc: undefined }
              : l
          ),
        };
        sceneJson = JSON.stringify(lightweight);
      }

      const id = editingAssetId || makeAssetId();
      const nextVersion = editingBaseAsset ? editingBaseAsset.version + 1 : 1;
      const nowIso = new Date().toISOString();
      const prevHist = editingBaseAsset ? [...editingBaseAsset.versionHistory] : [];
      if (editingBaseAsset) {
        prevHist.push({
          version: editingBaseAsset.version,
          savedAt: editingBaseAsset.importedAt || nowIso,
          savedByEmail: editingBaseAsset.ownerEmail,
          summary: `Snapshot v${editingBaseAsset.version} avant édition Studio`,
          fileFormat: editingBaseAsset.fileFormat,
          fileSizeBytes: editingBaseAsset.fileSizeBytes,
          storageRef: editingBaseAsset.storageRef,
          status: editingBaseAsset.status,
        });
      }

      const approxBytes = Math.round((previewUrl.length * 3) / 4);
      const category: SonoraAssetCategory = editingBaseAsset?.category || activeEditor.category;

      await onSaveCreation(
        {
          id,
          title: creationTitle.trim(),
          description: `Créé avec ${activeEditor.label} (${activeEditor.width}×${activeEditor.height}) dans SONORA_DESIGN_STUDIO.`,
          category,
          editorKind,
          ownerEmail: currentEmail,
          importedAt: nowIso,
          fileFormat: 'image/jpeg',
          fileSizeBytes: approxBytes,
          width: activeEditor.width,
          height: activeEditor.height,
          version: nextVersion,
          usageRights: usageRights.trim() || 'Propriété Sonora',
          storageRef: `firestore://sonoraAssets/${id}`,
          previewDataUrl: previewUrl,
          designSceneJson: sceneJson.length <= 89000 ? sceneJson : undefined,
          status,
          versionHistory: prevHist.slice(-15),
        },
        editingBaseAsset
          ? `Nouvelle version v${nextVersion} créée dans ${activeEditor.label}`
          : `Création ${activeEditor.label} enregistrée dans SONORA_ASSET_LIBRARY`
      );

      onNotify(
        'ok',
        status === 'pending_approval'
          ? `Création « ${creationTitle} » enregistrée dans la bibliothèque et soumise au fondateur.`
          : `Brouillon « ${creationTitle} » enregistré dans SONORA_ASSET_LIBRARY.`
      );
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Erreur sauvegarde création.');
    } finally {
      setSaving(false);
    }
  };

  const libraryImageAssets = useMemo(
    () => assets.filter((a) => a.previewDataUrl && a.status !== 'archived'),
    [assets]
  );

  return (
    <div className="space-y-4">
      {/* 9 Specialized Editors switcher */}
      <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
            9 éditeurs spécialisés — SONORA_DESIGN_STUDIO
          </span>
          <span className="text-[11px] text-zinc-400">
            {activeEditor.width}×{activeEditor.height}px · {activeEditor.description}
          </span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {SPECIALIZED_EDITORS.map((ed) => (
            <button
              key={ed.kind}
              type="button"
              onClick={() => handleSwitchEditor(ed.kind)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                editorKind === ed.kind
                  ? 'bg-[#1DB954] text-black border-[#1DB954]'
                  : 'bg-[#0B0816] text-zinc-300 border-zinc-800 hover:border-purple-400'
              }`}
            >
              {ed.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Action Toolbar */}
      <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-3 flex flex-wrap items-center gap-2">
        <input
          value={creationTitle}
          onChange={(e) => setCreationTitle(e.target.value)}
          placeholder="Nom de la création"
          className="rounded-lg bg-[#0B0816] border border-zinc-800 px-3 py-1.5 text-xs font-semibold text-white min-w-[200px]"
        />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            title="Annuler"
            className="p-2 rounded-lg bg-[#0B0816] border border-zinc-800 text-zinc-200 hover:border-purple-400 cursor-pointer disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            title="Rétablir"
            className="p-2 rounded-lg bg-[#0B0816] border border-zinc-800 text-zinc-200 hover:border-purple-400 cursor-pointer disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          type="button"
          onClick={addTextLayer}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E1638] hover:bg-[#2B204A] text-[11px] font-semibold text-white cursor-pointer"
        >
          <Type className="w-3.5 h-3.5 text-[#1DB954]" />
          Texte
        </button>
        <button
          type="button"
          onClick={() => addShapeLayer('rect')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E1638] hover:bg-[#2B204A] text-[11px] font-semibold text-white cursor-pointer"
        >
          <Square className="w-3.5 h-3.5 text-emerald-300" />
          Forme
        </button>
        <button
          type="button"
          onClick={() => addShapeLayer('circle')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E1638] hover:bg-[#2B204A] text-[11px] font-semibold text-white cursor-pointer"
        >
          <Circle className="w-3.5 h-3.5 text-purple-300" />
          Cercle
        </button>
        <button
          type="button"
          onClick={() => addShapeLayer('star')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E1638] hover:bg-[#2B204A] text-[11px] font-semibold text-white cursor-pointer"
        >
          <Star className="w-3.5 h-3.5 text-amber-300" />
          Étoile
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImportDeviceImage}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E1638] hover:bg-[#2B204A] text-[11px] font-semibold text-white cursor-pointer"
        >
          <ImagePlus className="w-3.5 h-3.5 text-sky-300" />
          Photo appareil
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#8B2DF5]/20 hover:bg-[#8B2DF5]/35 border border-[#8B2DF5]/40 text-[11px] font-semibold text-purple-100 cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Depuis Bibliothèque ({libraryImageAssets.length})
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => exportCanvasImage('png')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportCanvasImage('jpeg')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            JPG
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveToAssetLibrary('draft')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-700 text-[11px] font-semibold text-zinc-200 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            Brouillon
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveToAssetLibrary('pending_approval')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1DB954] hover:bg-[#1ed760] text-[11px] font-extrabold text-black cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Enregistrer & soumettre
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Canvas + Inspector/Layers */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Interactive Canvas Area */}
        <div className="xl:col-span-8 rounded-2xl border border-[#2B204A] bg-[radial-gradient(#241B40_1px,transparent_1px)] [background-size:16px_16px] p-4 flex flex-col items-center gap-3 overflow-auto">
          <canvas
            ref={canvasRef}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={handleCanvasMouseUp}
            className="max-w-full max-h-[540px] rounded-xl shadow-2xl border border-zinc-700/70 cursor-move bg-black"
          />
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-zinc-400">
            <label className="inline-flex items-center gap-1.5">
              Fond 1
              <input
                type="color"
                value={scene.bgColor}
                onChange={(e) => commitScene({ ...scene, bgColor: e.target.value })}
                className="w-6 h-6 rounded bg-transparent cursor-pointer"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              Dégradé
              <input
                type="color"
                value={scene.bgGradientTo || scene.bgColor}
                onChange={(e) => commitScene({ ...scene, bgGradientTo: e.target.value })}
                className="w-6 h-6 rounded bg-transparent cursor-pointer"
              />
            </label>
            <span>Glissez un élément directement sur le canevas pour le déplacer.</span>
          </div>
        </div>

        {/* Right Inspector & Layers */}
        <div className="xl:col-span-4 space-y-4">
          {/* Selected Element Properties */}
          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-purple-200">
                Propriétés de l’élément
              </h4>
              {selectedLayer && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={duplicateSelected}
                    title="Dupliquer"
                    className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLayer(selectedLayer.id)}
                    title="Supprimer"
                    className="p-1.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {!selectedLayer ? (
              <p className="text-xs text-zinc-400">
                Cliquez sur un élément du canevas ou de la liste des calques pour modifier sa taille,
                sa couleur, sa police ou son alignement.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {selectedLayer.kind === 'text' && (
                  <>
                    <textarea
                      rows={2}
                      value={selectedLayer.text || ''}
                      onChange={(e) => updateSelected({ text: e.target.value })}
                      className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-2.5 py-1.5 text-white"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={selectedLayer.fontFamily || STUDIO_FONTS[0]}
                        onChange={(e) => updateSelected({ fontFamily: e.target.value })}
                        className="rounded-lg bg-[#0B0816] border border-zinc-800 px-2 py-1.5 text-[11px] text-white"
                      >
                        <option value={STUDIO_FONTS[0]}>Sans-Serif</option>
                        <option value={STUDIO_FONTS[1]}>Serif</option>
                        <option value={STUDIO_FONTS[2]}>Impact</option>
                        <option value={STUDIO_FONTS[3]}>Trebuchet</option>
                        <option value={STUDIO_FONTS[4]}>Monospace</option>
                      </select>
                      <input
                        type="number"
                        min={10}
                        max={140}
                        value={selectedLayer.fontSize || 32}
                        onChange={(e) =>
                          updateSelected({ fontSize: Number(e.target.value) || 24 })
                        }
                        className="rounded-lg bg-[#0B0816] border border-zinc-800 px-2 py-1.5 text-white"
                      />
                    </div>
                  </>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-zinc-400">Largeur (px)</span>
                    <input
                      type="number"
                      min={16}
                      max={2000}
                      value={Math.round(selectedLayer.w)}
                      onChange={(e) => updateSelected({ w: Number(e.target.value) || 40 })}
                      className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-2 py-1 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-zinc-400">Hauteur (px)</span>
                    <input
                      type="number"
                      min={16}
                      max={2000}
                      value={Math.round(selectedLayer.h)}
                      onChange={(e) => updateSelected({ h: Number(e.target.value) || 40 })}
                      className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-2 py-1 text-white"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300">
                    Couleur
                    <input
                      type="color"
                      value={selectedLayer.color}
                      onChange={(e) => updateSelected({ color: e.target.value })}
                      className="w-7 h-7 rounded bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="flex-1 space-y-0.5">
                    <span className="text-[10px] text-zinc-400">
                      Opacité {Math.round(selectedLayer.opacity * 100)}%
                    </span>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selectedLayer.opacity}
                      onChange={(e) => updateSelected({ opacity: Number(e.target.value) })}
                      className="w-full accent-[#1DB954]"
                    />
                  </label>
                </div>

                {/* Align tools */}
                <div className="flex items-center gap-1 pt-1">
                  <span className="text-[10px] text-zinc-400 mr-1">Aligner :</span>
                  {[
                    { k: 'left' as const, icon: AlignStartHorizontal },
                    { k: 'centerX' as const, icon: AlignCenterHorizontal },
                    { k: 'right' as const, icon: AlignEndHorizontal },
                    { k: 'top' as const, icon: AlignStartVertical },
                    { k: 'centerY' as const, icon: AlignCenterVertical },
                    { k: 'bottom' as const, icon: AlignEndVertical },
                  ].map((al) => {
                    const Icon = al.icon;
                    return (
                      <button
                        key={al.k}
                        type="button"
                        onClick={() => alignSelected(al.k)}
                        className="p-1.5 rounded bg-[#0B0816] hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-800/80">
              <label className="text-[10px] text-zinc-400 block mb-1">Droits d’utilisation</label>
              <input
                value={usageRights}
                onChange={(e) => setUsageRights(e.target.value)}
                className="w-full rounded-lg bg-[#0B0816] border border-zinc-800 px-2.5 py-1.5 text-[11px] text-white"
              />
            </div>
          </div>

          {/* Layers panel */}
          <div className="rounded-2xl border border-[#2B204A] bg-[#130E24] p-4 space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-purple-200">
              Calques ({scene.layers.length})
            </h4>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {[...scene.layers].reverse().map((layer) => {
                const isSel = layer.id === selectedId;
                return (
                  <div
                    key={layer.id}
                    onClick={() => setSelectedId(layer.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer ${
                      isSel
                        ? 'bg-[#1DB954]/15 border-[#1DB954]/60 text-white'
                        : 'bg-[#0B0816] border-zinc-800 text-zinc-300 hover:border-purple-400/40'
                    }`}
                  >
                    <span className="flex-1 truncate font-semibold">{layer.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveLayerOrder(layer.id, 'up');
                      }}
                      className="p-0.5 hover:text-white cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveLayerOrder(layer.id, 'down');
                      }}
                      className="p-0.5 hover:text-white cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        commitScene({
                          ...scene,
                          layers: scene.layers.map((x) =>
                            x.id === layer.id ? { ...x, visible: !x.visible } : x
                          ),
                        });
                      }}
                      className="p-0.5 hover:text-white cursor-pointer"
                    >
                      {layer.visible ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3 text-zinc-500" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        commitScene({
                          ...scene,
                          layers: scene.layers.map((x) =>
                            x.id === layer.id ? { ...x, locked: !x.locked } : x
                          ),
                        });
                      }}
                      className="p-0.5 hover:text-white cursor-pointer"
                    >
                      {layer.locked ? (
                        <Lock className="w-3 h-3 text-amber-300" />
                      ) : (
                        <Unlock className="w-3 h-3 text-zinc-400" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Insert from SONORA_ASSET_LIBRARY */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-2xl w-full rounded-2xl border border-[#2B204A] bg-[#130E24] p-5 space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                Choisir un média depuis SONORA_ASSET_LIBRARY
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {libraryImageAssets.length === 0 ? (
              <p className="text-xs text-zinc-400 py-8 text-center">
                Importez d’abord une photo ou un média dans SONORA_MEDIA_CENTER.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto pr-1">
                {libraryImageAssets.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => handleInsertFromLibrary(a)}
                    className="rounded-xl border border-zinc-800 hover:border-[#1DB954] bg-[#0B0816] p-2 text-left space-y-1.5 cursor-pointer"
                  >
                    <img
                      src={a.previewDataUrl}
                      alt={a.title}
                      className="w-full h-24 object-cover rounded-lg"
                    />
                    <div className="text-[11px] font-bold text-white truncate">{a.title}</div>
                    <div className="text-[9px] text-zinc-400 truncate">
                      {a.id} · v{a.version}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
