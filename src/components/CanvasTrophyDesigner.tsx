import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Palette,
  Send,
  Sparkles,
  Trophy,
  Upload,
} from 'lucide-react';
import { OFFICIAL_AWARD_CATEGORIES } from '../data/creatorEcosystemPresets';
import { AwardCeremony, TrophyTemplate, UserProfile } from '../types';

type CardThemeId = 'gold' | 'violet' | 'emerald' | 'noir';

const THEMES: Record<
  CardThemeId,
  { label: string; bg1: string; bg2: string; accent: string; text: string; sub: string }
> = {
  gold: {
    label: 'Or Royal',
    bg1: '#1C1408',
    bg2: '#0B0804',
    accent: '#FFB800',
    text: '#FFF8E1',
    sub: '#E6C265',
  },
  violet: {
    label: 'Violet Cosmique',
    bg1: '#2A1158',
    bg2: '#0C071A',
    accent: '#C084FC',
    text: '#FAF5FF',
    sub: '#D8B4FE',
  },
  emerald: {
    label: 'Émeraude Élite',
    bg1: '#07241A',
    bg2: '#040E0B',
    accent: '#1DB954',
    text: '#ECFDF5',
    sub: '#6EE7B7',
  },
  noir: {
    label: 'Noir Prestige',
    bg1: '#18181B',
    bg2: '#09090B',
    accent: '#F4F4F5',
    text: '#FFFFFF',
    sub: '#A1A1AA',
  },
};

function compressImageToDataUrl(
  file: File,
  maxDim: number,
  quality: number,
  maxChars: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture de l’image impossible.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format d’image non pris en charge.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d');
        if (!ctx) {
          reject(new Error('Contexte graphique indisponible.'));
          return;
        }
        ctx.fillStyle = '#111111';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let q = quality;
        let out = off.toDataURL('image/jpeg', q);
        while (out.length > maxChars && q > 0.35) {
          q -= 0.1;
          out = off.toDataURL('image/jpeg', q);
        }
        if (out.length > maxChars) {
          // Final downscale if still over budget
          const small = document.createElement('canvas');
          small.width = Math.max(120, Math.round(w * 0.65));
          small.height = Math.max(120, Math.round(h * 0.65));
          const sctx = small.getContext('2d');
          if (sctx) {
            sctx.fillStyle = '#111111';
            sctx.fillRect(0, 0, small.width, small.height);
            sctx.drawImage(img, 0, 0, small.width, small.height);
            out = small.toDataURL('image/jpeg', 0.6);
          }
        }
        resolve(out);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  let line = '';
  let linesDrawn = 0;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + linesDrawn * lineHeight);
      linesDrawn += 1;
      line = words[i];
      if (linesDrawn >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, y + linesDrawn * lineHeight);
  }
}

interface CanvasTrophyDesignerProps {
  users: UserProfile[];
  trophyTemplates: TrophyTemplate[];
  awardCeremonies: AwardCeremony[];
  onSaveTrophyTemplate: (tpl: Omit<TrophyTemplate, 'updatedAt'>) => Promise<void>;
  onAwardTrophy: (payload: {
    creator: UserProfile;
    trophy: TrophyTemplate;
    reason: string;
    ceremonyId?: string;
    customImageDataUrl?: string;
    catalogCardDataUrl?: string;
    sponsorName?: string;
    sponsorLogoDataUrl?: string;
    deliveryStatus?: 'pending' | 'verified' | 'delivered';
    verifiedByAgent?: string;
    publicShowcase?: boolean;
  }) => Promise<void>;
}

export const CanvasTrophyDesigner: React.FC<CanvasTrophyDesignerProps> = ({
  users,
  trophyTemplates,
  awardCeremonies,
  onSaveTrophyTemplate,
  onAwardTrophy,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  const [theme, setTheme] = useState<CardThemeId>('gold');
  const [trophyName, setTrophyName] = useState('Grand Trophée Sonora d’Or');
  const [category, setCategory] = useState<string>(OFFICIAL_AWARD_CATEGORIES[0]);
  const [editionDate, setEditionDate] = useState('Édition 2026');
  const [recipientUid, setRecipientUid] = useState('');
  const [reason, setReason] = useState('Distinction officielle validée par le Jury Sonora.');
  const [rewardLabel, setRewardLabel] = useState('');
  const [ceremonyId, setCeremonyId] = useState('');
  const [iconStyle, setIconStyle] = useState<TrophyTemplate['iconStyle']>('trophy');
  const [customImageDataUrl, setCustomImageDataUrl] = useState<string>('');
  const [sponsorName, setSponsorName] = useState('');
  const [sponsorLogoDataUrl, setSponsorLogoDataUrl] = useState<string>('');
  const [verifiedByAgent, setVerifiedByAgent] = useState('Agent Récompenses Sonora');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const recipient = users.find((u) => u.uid === recipientUid) || null;
  const activeTheme = THEMES[theme];

  const drawCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 900;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, activeTheme.bg1);
    grad.addColorStop(1, activeTheme.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial spotlight behind trophy
    const spot = ctx.createRadialGradient(W / 2, 320, 20, W / 2, 320, 260);
    spot.addColorStop(0, `${activeTheme.accent}44`);
    spot.addColorStop(1, `${activeTheme.accent}00`);
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, 620);

    // Double prestige border
    ctx.strokeStyle = `${activeTheme.accent}B0`;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = `${activeTheme.accent}45`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Header label
    ctx.textAlign = 'center';
    ctx.fillStyle = activeTheme.sub;
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('SONORA AWARDS · CATALOGUE OFFICIEL', W / 2, 94);

    // Decorative line
    ctx.fillStyle = activeTheme.accent;
    ctx.fillRect(W / 2 - 70, 114, 140, 2.5);

    // Trophy emblem or imported image
    const cx = W / 2;
    const cy = 310;
    const radius = 128;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = `${activeTheme.accent}18`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = activeTheme.accent;
    ctx.stroke();
    ctx.clip();

    if (loadedImgRef.current && customImageDataUrl) {
      const img = loadedImgRef.current;
      const aspect = img.width / Math.max(1, img.height);
      let dw = radius * 2;
      let dh = radius * 2;
      if (aspect > 1) {
        dh = dw / aspect;
      } else {
        dw = dh * aspect;
      }
      ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
    } else {
      // Stylized geometric trophy fallback
      ctx.fillStyle = activeTheme.accent;
      ctx.font = '700 108px serif';
      ctx.textBaseline = 'middle';
      const glyph =
        iconStyle === 'crown'
          ? '♛'
          : iconStyle === 'star'
          ? '★'
          : iconStyle === 'flame'
          ? '✦'
          : '🏆';
      ctx.fillText(glyph, cx, cy + 4);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();

    // Category pill text (flat editorial, no noisy box)
    ctx.fillStyle = activeTheme.accent;
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(category.toUpperCase().slice(0, 40), W / 2, 492);

    // Trophy Title
    ctx.fillStyle = activeTheme.text;
    ctx.font = '800 40px system-ui, -apple-system, sans-serif';
    wrapCanvasText(ctx, trophyName || 'Trophée Officiel', W / 2, 548, W - 120, 46, 2);

    // Recipient Block
    ctx.fillStyle = `${activeTheme.accent}CC`;
    ctx.font = '600 17px system-ui, -apple-system, sans-serif';
    ctx.fillText('DÉCERNÉ À', W / 2, 650);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 36px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      (recipient?.artistName || recipient?.displayName || 'Lauréat Sonora').slice(0, 34),
      W / 2,
      698
    );

    // Reason copy
    ctx.fillStyle = `${activeTheme.text}CC`;
    ctx.font = '400 20px system-ui, -apple-system, sans-serif';
    wrapCanvasText(ctx, reason || '', W / 2, 746, W - 130, 26, 2);

    // Footer metadata
    ctx.fillStyle = activeTheme.sub;
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    const footText = [editionDate, rewardLabel.trim()].filter(Boolean).join('  ·  ');
    ctx.fillText(footText.slice(0, 60), W / 2, 824);

    ctx.fillStyle = `${activeTheme.text}88`;
    ctx.font = '500 14px system-ui, -apple-system, sans-serif';
    const sponsorLine = sponsorName.trim()
      ? `Sponsor officiel : ${sponsorName.trim()}  ·  Vitrine publique vérifiée`
      : 'Vitrine officielle du profil créateur · Réception vérifiée';
    ctx.fillText(sponsorLine.slice(0, 72), W / 2, 854);
  }, [activeTheme, category, customImageDataUrl, editionDate, iconStyle, reason, recipient, rewardLabel, sponsorName, trophyName]);

  useEffect(() => {
    if (!customImageDataUrl) {
      loadedImgRef.current = null;
      drawCard();
      return;
    }
    const img = new Image();
    img.onload = () => {
      loadedImgRef.current = img;
      drawCard();
    };
    img.onerror = () => {
      loadedImgRef.current = null;
      drawCard();
    };
    img.src = customImageDataUrl;
  }, [customImageDataUrl, drawCard]);

  useEffect(() => {
    drawCard();
  }, [drawCard]);

  const handleImportImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg('');
    try {
      const compressed = await compressImageToDataUrl(file, 420, 0.72, 185000);
      setCustomImageDataUrl(compressed);
      setStatusMsg('Image du trophée importée et optimisée.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erreur lors de l’import de l’image.');
    }
  };

  const handleImportSponsorLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 160, 0.72, 65000);
      setSponsorLogoDataUrl(compressed);
      setStatusMsg('Logo sponsor importé et prêt pour la carte trophée.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Impossible d’importer le logo sponsor.');
    }
  };

  const applyExistingTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    const tpl = trophyTemplates.find((t) => t.id === tplId);
    if (!tpl) return;
    setTrophyName(tpl.name);
    setCategory(tpl.category || OFFICIAL_AWARD_CATEGORIES[0]);
    setIconStyle(tpl.iconStyle);
    setRewardLabel(tpl.rewardValueLabel || '');
    setCustomImageDataUrl(tpl.customImageDataUrl || '');
    setStatusMsg(`Modèle « ${tpl.name} » chargé sur le canevas.`);
  };

  const buildCompressedCatalogCard = (): string | undefined => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const out = document.createElement('canvas');
    out.width = 480;
    out.height = 600;
    const ctx = out.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(canvas, 0, 0, 480, 600);
    let q = 0.72;
    let url = out.toDataURL('image/jpeg', q);
    while (url.length > 235000 && q > 0.35) {
      q -= 0.1;
      url = out.toDataURL('image/jpeg', q);
    }
    return url.length <= 245000 ? url : undefined;
  };

  const handleSaveTemplate = async () => {
    if (!trophyName.trim()) {
      setStatusMsg('Indiquez un nom de trophée avant d’enregistrer.');
      return;
    }
    setBusy(true);
    setStatusMsg('');
    try {
      await onSaveTrophyTemplate({
        id: selectedTemplateId || `tpl_${Date.now()}`,
        name: trophyName.trim().slice(0, 120),
        description: reason.trim().slice(0, 400) || 'Trophée personnalisé créé dans le studio Canvas.',
        category: category.trim().slice(0, 80) || 'Distinction',
        criteria: 'Validation par le Jury et la direction Sonora.',
        iconStyle,
        accentColor: activeTheme.accent,
        customImageDataUrl: customImageDataUrl || undefined,
        rewardValueLabel: rewardLabel.trim() || undefined,
        validityPeriod: editionDate.trim() || undefined,
        isActive: true,
      });
      setStatusMsg('Modèle de trophée sauvegardé dans le catalogue.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendToProfileShowcase = async () => {
    if (!recipient) {
      setStatusMsg('Sélectionnez d’abord le créateur destinataire.');
      return;
    }
    setBusy(true);
    setStatusMsg('');
    try {
      const cardDataUrl = buildCompressedCatalogCard();
      const tpl: TrophyTemplate = {
        id: selectedTemplateId || `tpl_${Date.now()}`,
        name: trophyName.trim().slice(0, 120) || 'Trophée Officiel',
        description: reason.trim(),
        category: category.trim() || 'Distinction',
        criteria: 'Validation Sonora',
        iconStyle,
        accentColor: activeTheme.accent,
        customImageDataUrl: customImageDataUrl || undefined,
        rewardValueLabel: rewardLabel.trim() || undefined,
        isActive: true,
      };
      await onAwardTrophy({
        creator: recipient,
        trophy: tpl,
        reason: reason.trim() || 'Distinction officielle remise par Sonora.',
        ceremonyId: ceremonyId || undefined,
        customImageDataUrl: customImageDataUrl || undefined,
        catalogCardDataUrl: cardDataUrl,
        sponsorName: sponsorName.trim() || undefined,
        sponsorLogoDataUrl: sponsorLogoDataUrl || undefined,
        deliveryStatus: 'verified',
        verifiedByAgent: verifiedByAgent.trim() || 'Agent Récompenses Sonora',
        publicShowcase: true,
      });
      setStatusMsg(
        `Carte catalogue & trophée vérifiés envoyés directement sur le profil public de ${recipient.displayName} (sans fil de discussion public).`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `sonora-trophees-${(recipient?.displayName || 'laureat').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#FFB800]" />
            Studio Canevas — Créer, importer un trophée & envoyer en vitrine profil
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Les trophées et cartes catalogue sont placés directement dans la vitrine de récompenses du profil créateur (jamais dans les discussions privées).
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Exporter PNG
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-7 space-y-3 text-xs">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Charger un modèle existant</span>
              <select
                value={selectedTemplateId}
                onChange={(e) => applyExistingTemplate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
              >
                <option value="">Nouveau trophée personnalisé...</option>
                {trophyTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Importer une image de trophée</span>
              <label className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg bg-zinc-950 border border-dashed border-amber-500/50 hover:border-[#FFB800] text-[#FFB800] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{customImageDataUrl ? 'Changer l’image' : 'Choisir un fichier (PNG/JPG)'}</span>
                <input type="file" accept="image/*" onChange={handleImportImage} className="hidden" />
              </label>
            </label>
          </div>

          <div className="grid sm:grid-cols-4 gap-2">
            {(Object.keys(THEMES) as CardThemeId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setTheme(id)}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                  theme === id
                    ? 'border-[#FFB800] bg-amber-500/15 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {THEMES[id].label}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Titre du trophée / carte</span>
              <input
                type="text"
                value={trophyName}
                onChange={(e) => setTrophyName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Catégorie officielle</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
              >
                {OFFICIAL_AWARD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Distinction Spéciale">Distinction Spéciale</option>
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Date / Édition</span>
              <input
                type="text"
                value={editionDate}
                onChange={(e) => setEditionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Icône de secours</span>
              <select
                value={iconStyle}
                onChange={(e) => setIconStyle(e.target.value as TrophyTemplate['iconStyle'])}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
              >
                <option value="trophy">Trophée</option>
                <option value="crown">Couronne</option>
                <option value="star">Étoile</option>
                <option value="award">Médaille</option>
                <option value="flame">Flamme</option>
                <option value="sparkles">Éclats</option>
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Mention récompense</span>
              <input
                type="text"
                value={rewardLabel}
                onChange={(e) => setRewardLabel(e.target.value)}
                placeholder="Ex. Lauréat Top 1"
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Destinataire (vitrine du profil)</span>
              <select
                value={recipientUid}
                onChange={(e) => setRecipientUid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
              >
                <option value="">Choisir un utilisateur / artiste...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.artistName || u.displayName} ({u.email})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-zinc-400 font-semibold">Cérémonie liée (optionnel)</span>
              <select
                value={ceremonyId}
                onChange={(e) => setCeremonyId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
              >
                <option value="">Aucune cérémonie précise</option>
                {awardCeremonies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} · {c.editionLabel}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-zinc-400 font-semibold">Motif officiel / Citation du jury</span>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white resize-none"
            />
          </label>

          {customImageDataUrl && (
            <button
              type="button"
              onClick={() => setCustomImageDataUrl('')}
              className="text-[11px] text-rose-300 hover:underline cursor-pointer"
            >
              Retirer l’image importée et revenir à l’icône géométrique
            </button>
          )}

          {/* Espace Sponsoring & Vérification d’envoi */}
          <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 p-3 space-y-2.5">
            <p className="text-[11px] font-bold text-purple-200 uppercase tracking-wider">
              Espace Sponsoring & Vérification d’envoi
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-zinc-400 font-semibold">Nom du sponsor (optionnel)</span>
                <input
                  type="text"
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="Ex. Sonora Partner Music"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-zinc-400 font-semibold">Agent vérificateur de réception</span>
                <input
                  type="text"
                  value={verifiedByAgent}
                  onChange={(e) => setVerifiedByAgent(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-950 border border-dashed border-purple-400/50 hover:border-purple-300 text-purple-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{sponsorLogoDataUrl ? 'Changer le logo sponsor' : 'Importer logo sponsor'}</span>
                <input type="file" accept="image/*" onChange={handleImportSponsorLogo} className="hidden" />
              </label>
              {sponsorLogoDataUrl && (
                <div className="flex items-center gap-2">
                  <img
                    src={sponsorLogoDataUrl}
                    alt="Sponsor"
                    className="w-7 h-7 rounded object-cover border border-purple-400/40"
                  />
                  <button
                    type="button"
                    onClick={() => setSponsorLogoDataUrl('')}
                    className="text-[11px] text-rose-300 hover:underline cursor-pointer"
                  >
                    Retirer
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              <Trophy className="w-3.5 h-3.5 text-[#FFB800]" />
              Enregistrer comme modèle
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSendToProfileShowcase}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFB800] hover:bg-[#ffc62e] text-black font-bold cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              Envoyer dans la vitrine profil
            </button>
          </div>

          {statusMsg && (
            <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-zinc-400 pt-1">
            <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
            <span>
              Astuce : les cartes sont automatiquement compressées pour s’afficher rapidement sur tous les profils sans ralentir Sonora.
            </span>
          </div>
        </div>

        {/* Live Canvas Preview */}
        <div className="lg:col-span-5 flex flex-col items-center gap-2">
          <div className="w-full max-w-[320px] rounded-xl overflow-hidden border border-zinc-700 shadow-2xl bg-black">
            <canvas ref={canvasRef} className="w-full h-auto block" />
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
            <Award className="w-3.5 h-3.5 text-[#FFB800]" />
            Aperçu en temps réel de la carte catalogue
          </span>
        </div>
      </div>
    </div>
  );
};
