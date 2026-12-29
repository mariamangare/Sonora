import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, ImagePlus, Palette } from 'lucide-react';
import { HeroBannerConfig } from '../types';

interface CanvasDesignerProps {
  currentBanner: HeroBannerConfig | null;
  onApplyBanner: (banner: HeroBannerConfig) => Promise<void>;
}

const PRESET_SIZES = [
  { id: 'hero', label: 'Bannière Accueil (1200×420)', w: 1200, h: 420 },
  { id: 'chart', label: 'Carte Classement (960×420)', w: 960, h: 420 },
  { id: 'poster', label: 'Affiche Boost (800×800)', w: 800, h: 800 },
];

export const CanvasDesigner: React.FC<CanvasDesignerProps> = ({
  currentBanner,
  onApplyBanner,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sizeId, setSizeId] = useState('hero');
  const [headline, setHeadline] = useState(
    currentBanner?.headline || 'Sonora — La scène musicale libre'
  );
  const [subtitle, setSubtitle] = useState(
    currentBanner?.subtitle ||
      'Écoutez gratuitement, publiez vos morceaux et grimpez dans les classements IA.'
  );
  const [kicker, setKicker] = useState(currentBanner?.kicker || 'Sélection Officielle · 2026');
  const [ctaLabel, setCtaLabel] = useState(currentBanner?.ctaLabel || 'Explorer les classements');
  const [colorA, setColorA] = useState('#0b2f1b');
  const [colorB, setColorB] = useState('#09090b');
  const [accent, setAccent] = useState('#1db954');
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [applying, setApplying] = useState(false);

  const dims = PRESET_SIZES.find((p) => p.id === sizeId) || PRESET_SIZES[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = dims.w;
    canvas.height = dims.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, dims.w, dims.h);
    grad.addColorStop(0, colorA);
    grad.addColorStop(1, colorB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, dims.w, dims.h);

    // Optional photo overlay
    if (bgImage) {
      const scale = Math.max(dims.w / bgImage.width, dims.h / bgImage.height);
      const dw = bgImage.width * scale;
      const dh = bgImage.height * scale;
      ctx.globalAlpha = 0.52;
      ctx.drawImage(bgImage, (dims.w - dw) / 2, (dims.h - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
      const scrim = ctx.createLinearGradient(0, 0, dims.w * 0.9, dims.h);
      scrim.addColorStop(0, 'rgba(9,9,11,0.88)');
      scrim.addColorStop(1, 'rgba(9,9,11,0.28)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, dims.w, dims.h);
    }

    // Subtle geometric accent waves
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(dims.w * 0.88, dims.h * 0.5, 110 + i * 52, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Kicker
    const padX = Math.round(dims.w * 0.06);
    ctx.fillStyle = accent;
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(kicker, padX, Math.round(dims.h * 0.3));

    // Headline wrapped cleanly
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${dims.h > 500 ? 52 : 48}px "Plus Jakarta Sans", sans-serif`;
    const words = headline.split(' ');
    let line = '';
    let y = Math.round(dims.h * 0.45);
    const maxW = dims.w * 0.72;
    words.forEach((word) => {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, padX, y);
        line = word;
        y += 56;
      } else {
        line = test;
      }
    });
    if (line) ctx.fillText(line, padX, y);

    // Subtitle
    ctx.fillStyle = '#d4d4d8';
    ctx.font = '400 21px "DM Sans", sans-serif';
    ctx.fillText(subtitle.slice(0, 92), padX, Math.min(dims.h - 48, y + 48));

    // CTA pill visual
    if (ctaLabel.trim()) {
      ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(ctaLabel).width;
      const bw = tw + 40;
      const bh = 42;
      const by = Math.min(dims.h - 56, y + 72);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(padX, by, bw, bh, 21);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.fillText(ctaLabel, padX + 20, by + 27);
    }
  }, [dims, headline, subtitle, kicker, ctaLabel, colorA, colorB, accent, bgImage]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setBgImage(img);
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `sonora-canvas-${sizeId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleApplyLive = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setApplying(true);
    try {
      let dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      if (dataUrl.length > 205000) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.5);
      }
      await onApplyBanner({
        bannerDataUrl: dataUrl.slice(0, 215000),
        kicker,
        headline,
        subtitle,
        ctaLabel,
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#1db954]" />
            Studio Canvas Admin
          </h2>
          <p className="text-xs text-zinc-400">
            Créez vos bannières et affiches visuelles puis appliquez-les en direct sur la page d’accueil.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-700 hover:border-zinc-500 text-xs font-semibold text-zinc-200 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exporter PNG
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={handleApplyLive}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-xs cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            {applying ? 'Application...' : 'Appliquer sur la plateforme'}
          </button>
        </div>
      </div>

      {/* Canvas Live Preview */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 overflow-hidden flex items-center justify-center">
        <canvas
          ref={canvasRef}
          className="w-full max-w-4xl h-auto rounded-xl border border-white/10"
        />
      </div>

      {/* Controls */}
      <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Format du Canvas</label>
            <select
              value={sizeId}
              onChange={(e) => setSizeId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
            >
              {PRESET_SIZES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Sur-titre</label>
            <input
              value={kicker}
              onChange={(e) => setKicker(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Titre principal</label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Sous-titre</label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Bouton d’action</label>
            <input
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="text-xs text-zinc-400 flex items-center gap-2">
              Fond 1
              <input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
            </label>
            <label className="text-xs text-zinc-400 flex items-center gap-2">
              Fond 2
              <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
            </label>
            <label className="text-xs text-zinc-400 flex items-center gap-2">
              Accent
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 cursor-pointer">
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              <ImagePlus className="w-3.5 h-3.5 text-[#1db954]" />
              Photo de fond
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
