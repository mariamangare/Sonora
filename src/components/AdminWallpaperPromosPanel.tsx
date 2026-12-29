import React, { useState } from 'react';
import {
  CreditCard,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  ShoppingBag,
  Sparkles,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { AppWallpaperConfig, PromoProductItem } from '../types';

interface AdminWallpaperPromosPanelProps {
  actorEmail: string;
  wallpaper: AppWallpaperConfig;
  promoProducts: PromoProductItem[];
  onSaveWallpaper: (cfg: AppWallpaperConfig) => Promise<void>;
  onSavePromoProduct: (item: Omit<PromoProductItem, 'updatedAt'>) => Promise<void>;
  onDeletePromoProduct: (id: string) => Promise<void>;
  onJumpToTab?: (tab: 'canvas' | 'networks' | 'settings' | 'design_system') => void;
}

export const AdminWallpaperPromosPanel: React.FC<AdminWallpaperPromosPanelProps> = ({
  actorEmail,
  wallpaper,
  promoProducts,
  onSaveWallpaper,
  onSavePromoProduct,
  onDeletePromoProduct,
  onJumpToTab,
}) => {
  const [wp, setWp] = useState<AppWallpaperConfig>(wallpaper);
  const [prodTitle, setProdTitle] = useState('');
  const [prodCategory, setProdCategory] = useState('Produit Promotion');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCta, setProdCta] = useState('Découvrir');
  const [prodUrl, setProdUrl] = useState('');
  const [prodBadge, setProdBadge] = useState('PROMO');
  const [prodImg, setProdImg] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const compressImage = (file: File, maxW: number, quality: number, cb: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveWp = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await onSaveWallpaper({ ...wp, updatedByEmail: actorEmail });
      setFeedback({
        kind: 'ok',
        text: wp.enabled
          ? 'Fond d’écran appliqué EN DIRECT sur toute la plateforme !'
          : 'Fond d’écran désactivé — thème sombre Sonora standard actif.',
      });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur sauvegarde fond d’écran.' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddProduct = async () => {
    if (!prodTitle.trim()) {
      setFeedback({ kind: 'err', text: 'Indiquez un titre pour le produit ou la promotion.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const id = `promo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      await onSavePromoProduct({
        id,
        title: prodTitle.trim(),
        category: prodCategory.trim() || 'Promotion',
        description: prodDesc.trim(),
        priceLabel: prodPrice.trim() || 'Offre spéciale',
        ctaLabel: prodCta.trim() || 'Découvrir',
        targetUrl: prodUrl.trim() || undefined,
        badge: prodBadge.trim() || undefined,
        imageDataUrl: prodImg || undefined,
        isActive: true,
        sortOrder: promoProducts.length + 1,
      });
      setProdTitle('');
      setProdDesc('');
      setProdPrice('');
      setProdUrl('');
      setProdImg('');
      setFeedback({ kind: 'ok', text: 'Produit ajouté et affiché en direct sur l’accueil public !' });
    } catch (e) {
      setFeedback({ kind: 'err', text: e instanceof Error ? e.message : 'Erreur ajout produit.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick links to Canvas, Payments & Design System */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onJumpToTab?.('canvas')}
          className="p-4 rounded-2xl bg-[#140E26] border border-[#A855F7]/30 hover:border-[#A855F7] text-left flex items-center gap-3 cursor-pointer"
        >
          <Sparkles className="w-6 h-6 text-[#C084FC]" />
          <div>
            <div className="text-sm font-bold text-white">Studio Canvas Temps Réel</div>
            <div className="text-xs text-white/55">Créer affiches, visuels & trophées</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onJumpToTab?.('networks')}
          className="p-4 rounded-2xl bg-[#140E26] border border-emerald-400/30 hover:border-emerald-400 text-left flex items-center gap-3 cursor-pointer"
        >
          <CreditCard className="w-6 h-6 text-emerald-300" />
          <div>
            <div className="text-sm font-bold text-white">Système de Paiement</div>
            <div className="text-xs text-white/55">Changer numéros, réseaux & devise</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onJumpToTab?.('design_system')}
          className="p-4 rounded-2xl bg-[#140E26] border border-pink-400/30 hover:border-pink-400 text-left flex items-center gap-3 cursor-pointer"
        >
          <Layers className="w-6 h-6 text-pink-300" />
          <div>
            <div className="text-sm font-bold text-white">Design System</div>
            <div className="text-xs text-white/55">Couleurs, boutons & composants</div>
          </div>
        </button>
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

      {/* Wallpaper Editor */}
      <div className="bg-[#120D22] border border-white/10 rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#C084FC]" /> Fonds d’écran de la plateforme (En direct)
            </h2>
            <p className="text-xs text-white/60">
              Importez une image, une photo de personnage ou un visuel promotionnel : il s’affiche immédiatement en arrière-plan de Sonora.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWp((p) => ({ ...p, enabled: !p.enabled }))}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-black/40 border border-white/15 text-xs font-bold text-white cursor-pointer"
          >
            {wp.enabled ? <ToggleRight className="w-5 h-5 text-emerald-400" /> : <ToggleLeft className="w-5 h-5 text-white/40" />}
            {wp.enabled ? 'Activé en direct' : 'Désactivé'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-3 text-xs">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) compressImage(f, 1200, 0.72, (url) => setWp((p) => ({ ...p, imageDataUrl: url, enabled: true })));
              }}
              className="text-white/75"
            />
            <input
              value={wp.characterLabel || ''}
              onChange={(e) => setWp({ ...wp, characterLabel: e.target.value })}
              placeholder="Nom du personnage / thème (ex. Artiste vedette de la semaine)"
              className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-white/70">
                Opacité du voile sombre ({Math.round(wp.overlayOpacity * 100)}%)
                <input
                  type="range"
                  min={0.2}
                  max={0.95}
                  step={0.05}
                  value={wp.overlayOpacity}
                  onChange={(e) => setWp({ ...wp, overlayOpacity: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
              <label className="space-y-1 text-white/70">
                Flou d’arrière-plan ({wp.blurPx}px)
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={wp.blurPx}
                  onChange={(e) => setWp({ ...wp, blurPx: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={wp.fitMode}
                onChange={(e) => setWp({ ...wp, fitMode: e.target.value as AppWallpaperConfig['fitMode'] })}
                className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              >
                <option value="cover">Plein écran (Cover)</option>
                <option value="contain">Image entière (Contain)</option>
              </select>
              <select
                value={wp.position}
                onChange={(e) => setWp({ ...wp, position: e.target.value as AppWallpaperConfig['position'] })}
                className="px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-white"
              >
                <option value="center">Centré</option>
                <option value="top">Haut (visage)</option>
                <option value="bottom">Bas</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveWp}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white font-bold flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Appliquer en direct
              </button>
              {wp.imageDataUrl && (
                <button
                  type="button"
                  onClick={() => setWp({ ...wp, imageDataUrl: undefined, enabled: false })}
                  className="px-4 py-2.5 rounded-2xl bg-white/10 text-white/80 cursor-pointer"
                >
                  Retirer l’image
                </button>
              )}
            </div>
          </div>

          <div className="relative h-56 rounded-2xl border border-white/15 overflow-hidden bg-[#090612] flex items-center justify-center">
            {wp.imageDataUrl ? (
              <>
                <img
                  src={wp.imageDataUrl}
                  alt={wp.characterLabel || 'Fond d’écran'}
                  className="absolute inset-0 w-full h-full"
                  style={{
                    objectFit: wp.fitMode,
                    objectPosition: wp.position,
                    filter: `blur(${wp.blurPx}px)`,
                  }}
                />
                <div
                  className="absolute inset-0"
                  style={{ backgroundColor: `rgba(9, 6, 18, ${wp.overlayOpacity})` }}
                />
                <div className="relative z-10 text-center space-y-1 px-4">
                  <div className="text-lg font-black text-white">Aperçu Sonora Live</div>
                  <div className="text-xs text-white/75">{wp.characterLabel || 'Fond d’écran actif'}</div>
                </div>
              </>
            ) : (
              <div className="text-xs text-white/40">Aucune image de fond sélectionnée</div>
            )}
          </div>
        </div>
      </div>

      {/* Specialized Promotional Products Catalog */}
      <div className="bg-[#120D22] border border-white/10 rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-300" /> Catalogue des Produits & Promotions ({promoProducts.length})
          </h2>
          <p className="text-xs text-white/60">
            Tout produit ou visuel promotionnel actif s’affiche automatiquement sur la page d’accueil publique de Sonora.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <input
            value={prodTitle}
            onChange={(e) => setProdTitle(e.target.value)}
            placeholder="Nom du produit / promo"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <input
            value={prodCategory}
            onChange={(e) => setProdCategory(e.target.value)}
            placeholder="Catégorie (ex. Merch, Pass VIP)"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <input
            value={prodPrice}
            onChange={(e) => setProdPrice(e.target.value)}
            placeholder="Prix / Offre (ex. 10 000 FCFA)"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <input
            value={prodBadge}
            onChange={(e) => setProdBadge(e.target.value)}
            placeholder="Badge (ex. PROMO, -30%)"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <input
            value={prodDesc}
            onChange={(e) => setProdDesc(e.target.value)}
            placeholder="Description courte"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white md:col-span-2"
          />
          <input
            value={prodCta}
            onChange={(e) => setProdCta(e.target.value)}
            placeholder="Bouton (ex. Commander)"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <input
            value={prodUrl}
            onChange={(e) => setProdUrl(e.target.value)}
            placeholder="Lien (optionnel https://...)"
            className="px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white"
          />
          <div className="md:col-span-3 flex items-center gap-3">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) compressImage(f, 720, 0.75, (url) => setProdImg(url));
              }}
              className="text-white/75"
            />
            {prodImg && <img src={prodImg} alt="Aperçu" className="w-12 h-12 rounded-xl object-cover border border-white/20" />}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleAddProduct}
            className="px-4 py-2.5 rounded-xl bg-amber-500 text-black font-black flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Publier le produit
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {promoProducts.map((item) => (
            <div key={item.id} className="rounded-2xl bg-black/30 border border-white/10 overflow-hidden flex flex-col">
              {item.imageDataUrl && (
                <img src={item.imageDataUrl} alt={item.title} className="w-full h-36 object-cover" />
              )}
              <div className="p-4 flex-1 flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white text-sm truncate">{item.title}</span>
                  {item.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                      {item.badge}
                    </span>
                  )}
                </div>
                <div className="text-white/60">{item.category} · <span className="text-emerald-300 font-bold">{item.priceLabel}</span></div>
                {item.description && <p className="text-white/70 line-clamp-2">{item.description}</p>}
                <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSavePromoProduct({ ...item, isActive: !item.isActive })}
                    className="px-2.5 py-1 rounded-lg bg-white/10 text-white/80 cursor-pointer"
                  >
                    {item.isActive ? 'Visible' : 'Masqué'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePromoProduct(item.id)}
                    className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
