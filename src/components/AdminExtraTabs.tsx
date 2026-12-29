import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  BarChart3,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  Eye,
  ImagePlus,
  Megaphone,
  MessageSquare,
  Music,
  Palette,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Video,
  XCircle,
} from 'lucide-react';
import {
  AdminInvite,
  AdminMessage,
  AdminRolePreset,
  ArtistVerification,
  BrandConfig,
  MusicStyle,
  PromoVideo,
  SponsorAd,
  UserProfile,
} from '../types';
import {
  compressImageToDataUrl,
  extractVideoPosterAndDuration,
  getLocalVideoUrl,
  saveLocalVideoBlob,
} from '../utils/mediaStorage';
import { BrandLogo } from './BrandLogo';
import {
  COMMON_TIMEZONES,
  computeMetricsStats,
  DAY_LABELS,
  EMPTY_AD_METRICS,
  evaluatePromoVideoSchedule,
  isSafeExternalUrl,
  LaunchPromoItem,
} from '../utils/adScheduler';
import { LaunchAdOverlay } from './SponsoredPlacements';

/* ------------------------- 1. SPONSORS & ADS ------------------------- */
export const AdminSponsorsPanel: React.FC<{
  sponsors: SponsorAd[];
  onSaveSponsor: (ad: SponsorAd) => Promise<void>;
  onDeleteSponsor: (id: string) => Promise<void>;
}> = ({ sponsors, onSaveSponsor, onDeleteSponsor }) => {
  const [title, setTitle] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [description, setDescription] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Découvrir');
  const [targetUrl, setTargetUrl] = useState('');
  const [placement, setPlacement] = useState<SponsorAd['placement']>('partner_promo');
  const [accentColor, setAccentColor] = useState('#1db954');
  const [budgetLabel, setBudgetLabel] = useState('Sponsor Officiel');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToDataUrl(file, 900, 0.7);
    setImageDataUrl(compressed);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !sponsorName.trim()) return;
    setSaving(true);
    try {
      await onSaveSponsor({
        id: `sp_${Date.now()}`,
        title: title.trim().slice(0, 120),
        sponsorName: sponsorName.trim().slice(0, 100),
        description: description.trim().slice(0, 500),
        ctaLabel: ctaLabel.trim().slice(0, 60) || 'Voir',
        targetUrl: targetUrl.trim().slice(0, 500),
        placement,
        accentColor,
        budgetLabel: budgetLabel.trim().slice(0, 60),
        ...(imageDataUrl ? { imageDataUrl } : {}),
        isActive: true,
        sortOrder: sponsors.length + 1,
      });
      setTitle('');
      setSponsorName('');
      setDescription('');
      setTargetUrl('');
      setImageDataUrl('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#1db954]" />
          Catalogue Sponsors, Publicités & Partenaires
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Créez des campagnes publicitaires et promotions pour les partenaires. Elles apparaissent immédiatement sur l’accueil Sonora sans nuire à la gratuité des utilisateurs.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titre de la campagne / promo *"
            className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
          <input
            required
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            placeholder="Nom du sponsor / partenaire *"
            className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Message promotionnel..."
          className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white resize-none"
        />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={placement}
            onChange={(e) => setPlacement(e.target.value as SponsorAd['placement'])}
            className="px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          >
            <option value="home_banner">Bannière Accueil</option>
            <option value="partner_promo">Promo Partenaire</option>
            <option value="catalog_card">Carte Catalogue</option>
            <option value="audio_spot">Spot Audio</option>
          </select>
          <input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="Texte du bouton"
            className="px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <input
            value={budgetLabel}
            onChange={(e) => setBudgetLabel(e.target.value)}
            placeholder="Mention (ex: Sponsor)"
            className="px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <input
            type="color"
            value={accentColor}
            onChange={(e) => setAccentColor(e.target.value)}
            title="Couleur d’accent"
            className="h-10 w-full rounded-lg bg-zinc-950 border border-zinc-800 p-1 cursor-pointer"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="Lien externe (https://... optionnel)"
            className="flex-1 min-w-[200px] px-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 cursor-pointer hover:border-[#1db954]">
            <input type="file" accept="image/*" onChange={handlePickImage} className="hidden" />
            <ImagePlus className="w-4 h-4 text-[#1db954]" />
            {imageDataUrl ? 'Visuel prêt' : 'Visuel pub'}
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Publier la publicité
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sponsors.map((ad) => (
          <div
            key={ad.id}
            className="bg-[#121212] border border-zinc-800 rounded-xl p-4 flex flex-col gap-3"
          >
            {ad.imageDataUrl && (
              <img
                src={ad.imageDataUrl}
                alt={ad.title}
                className="w-full h-32 object-cover rounded-lg border border-zinc-800"
              />
            )}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold" style={{ color: ad.accentColor || '#1db954' }}>
                  {ad.sponsorName} · {ad.budgetLabel || ad.placement}
                </p>
                <h3 className="text-sm font-bold text-white truncate">{ad.title}</h3>
                {ad.description && (
                  <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{ad.description}</p>
                )}
              </div>
              <button
                onClick={() => onDeleteSponsor(ad.id)}
                className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer"
                title="Supprimer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-800/70">
              <button
                onClick={() => onSaveSponsor({ ...ad, isActive: !ad.isActive })}
                className={`font-semibold cursor-pointer ${
                  ad.isActive ? 'text-[#1db954]' : 'text-zinc-500'
                }`}
              >
                {ad.isActive ? 'Active (cliquer pour masquer)' : 'Masquée (activer)'}
              </button>
              {ad.targetUrl && (
                <a
                  href={ad.targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-zinc-300 hover:text-white"
                >
                  Lien <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------------- 2. PROMO VIDEOS & PHOTOS (ORDERED + SCHEDULED) ------------------------- */
export const AdminVideosPanel: React.FC<{
  videos: PromoVideo[];
  onSaveVideo: (vid: PromoVideo) => Promise<void>;
  onDeleteVideo: (id: string) => Promise<void>;
}> = ({ videos, onSaveVideo, onDeleteVideo }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Promotion');
  const [sponsorName, setSponsorName] = useState('Sonora');
  const [mediaType, setMediaType] = useState<'video' | 'image'>('video');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Découvrir');
  const [targetUrl, setTargetUrl] = useState('');
  const [showOnLaunch, setShowOnLaunch] = useState(true);
  const [skipAfterSec, setSkipAfterSec] = useState('5');
  const [displayDurationSec, setDisplayDurationSec] = useState('10');
  const [useSchedule, setUseSchedule] = useState(false);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('00:00');
  const [endDate, setEndDate] = useState(() =>
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [endTime, setEndTime] = useState('23:59');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [dailyStartHour, setDailyStartHour] = useState('00:00');
  const [dailyEndHour, setDailyEndHour] = useState('23:59');
  const [timezone, setTimezone] = useState('Africa/Abidjan');
  const [saving, setSaving] = useState(false);
  const [previewQueue, setPreviewQueue] = useState<LaunchPromoItem[] | null>(null);

  const sortedVideos = useMemo(
    () => [...videos].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)),
    [videos]
  );

  const handleMove = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= sortedVideos.length) return;
    const a = sortedVideos[idx];
    const b = sortedVideos[targetIdx];
    await Promise.all([
      onSaveVideo({ ...a, sortOrder: (targetIdx + 1) * 10 }),
      onSaveVideo({ ...b, sortOrder: (idx + 1) * 10 }),
    ]);
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const compressed = await compressImageToDataUrl(f, 1080, 0.78);
    setImageDataUrl(compressed);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      let videoLocalKey: string | undefined;
      let posterDataUrl: string | undefined;
      let durationSec = 0;

      if (mediaType === 'video' && videoFile) {
        videoLocalKey = `pvid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        await saveLocalVideoBlob(videoLocalKey, videoFile);
        const meta = await extractVideoPosterAndDuration(videoFile);
        posterDataUrl = meta.posterDataUrl || undefined;
        durationSec = meta.durationSec;
      }

      const maxOrder = sortedVideos.reduce((m, x) => Math.max(m, x.sortOrder ?? 0), 0);

      await onSaveVideo({
        id: `vid_${Date.now()}`,
        title: title.trim().slice(0, 120),
        description: description.trim().slice(0, 400),
        category: category.trim().slice(0, 60),
        sponsorName: sponsorName.trim().slice(0, 100),
        mediaType,
        ...(imageDataUrl ? { imageDataUrl } : {}),
        ...(videoUrl.trim() ? { videoUrl: videoUrl.trim().slice(0, 500) } : {}),
        ...(videoLocalKey ? { videoLocalKey } : {}),
        ...(posterDataUrl ? { posterDataUrl } : {}),
        durationSec,
        ctaLabel: ctaLabel.trim().slice(0, 60) || 'Découvrir',
        ...(targetUrl.trim() ? { targetUrl: targetUrl.trim().slice(0, 500) } : {}),
        showOnLaunch,
        sortOrder: maxOrder + 10,
        skipAfterSec: Math.max(0, Math.min(60, Number(skipAfterSec) || 5)),
        displayDurationSec: Math.max(3, Math.min(120, Number(displayDurationSec) || 10)),
        ...(useSchedule
          ? {
              startDate,
              startTime,
              endDate,
              endTime,
              daysOfWeek: daysOfWeek.length > 0 ? daysOfWeek : [0, 1, 2, 3, 4, 5, 6],
              dailyStartHour,
              dailyEndHour,
              timezone,
            }
          : {}),
        metrics: { ...EMPTY_AD_METRICS },
        isActive: true,
      });
      setTitle('');
      setDescription('');
      setVideoUrl('');
      setVideoFile(null);
      setImageDataUrl('');
      setTargetUrl('');
    } finally {
      setSaving(false);
    }
  };

  const openFullPreview = (v: PromoVideo) => {
    setPreviewQueue([
      {
        kind: 'promo_video',
        id: v.id,
        sortOrder: v.sortOrder ?? 10,
        title: v.title,
        sponsorName: v.sponsorName || 'Sonora Officiel',
        description: v.description,
        ctaLabel: v.ctaLabel || 'Découvrir',
        targetUrl: v.targetUrl,
        mediaType: v.videoLocalKey || v.videoUrl ? 'video' : 'image',
        imageDataUrl: v.imageDataUrl || v.posterDataUrl,
        videoLocalKey: v.videoLocalKey,
        videoUrl: v.videoUrl,
        posterDataUrl: v.posterDataUrl,
        skipAfterSec: 0,
        displayDurationSec: Math.max(3, Math.min(120, v.displayDurationSec ?? 10)),
        promoVideo: v,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-[#1db954]" />
            Vidéos & Photos Promotionnelles (Ordre & Plein Écran)
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Publiez des vidéos courtes ou des photos avec lien externe, choisissez l’ordre d’affichage à l’entrée de Sonora et suivez les vues en temps réel.
          </p>
        </div>
        {sortedVideos.filter((v) => v.isActive && v.showOnLaunch).length > 0 && (
          <button
            type="button"
            onClick={() =>
              setPreviewQueue(
                sortedVideos
                  .filter((v) => v.isActive && v.showOnLaunch)
                  .map((v) => ({
                    kind: 'promo_video',
                    id: v.id,
                    sortOrder: v.sortOrder ?? 10,
                    title: v.title,
                    sponsorName: v.sponsorName || 'Sonora Officiel',
                    description: v.description,
                    ctaLabel: v.ctaLabel || 'Découvrir',
                    targetUrl: v.targetUrl,
                    mediaType: v.videoLocalKey || v.videoUrl ? 'video' : 'image',
                    imageDataUrl: v.imageDataUrl || v.posterDataUrl,
                    videoLocalKey: v.videoLocalKey,
                    videoUrl: v.videoUrl,
                    posterDataUrl: v.posterDataUrl,
                    skipAfterSec: 0,
                    displayDurationSec: Math.max(3, Math.min(120, v.displayDurationSec ?? 10)),
                    promoVideo: v,
                  }))
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8B2DF5] text-white text-xs font-bold cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> Tester la rotation plein écran
          </button>
        )}
      </div>

      <form
        onSubmit={handlePublish}
        className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMediaType('video')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              mediaType === 'video' ? 'bg-[#1db954] text-black' : 'bg-zinc-900 text-zinc-300'
            }`}
          >
            Vidéo courte (quelques minutes)
          </button>
          <button
            type="button"
            onClick={() => setMediaType('image')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              mediaType === 'image' ? 'bg-[#1db954] text-black' : 'bg-zinc-900 text-zinc-300'
            }`}
          >
            Photo promotionnelle
          </button>
          <label className="ml-auto flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={showOnLaunch}
              onChange={(e) => setShowOnLaunch(e.target.checked)}
              className="accent-[#1db954]"
            />
            Afficher en plein écran à l’ouverture
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titre de la promotion *"
            className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
          <input
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            placeholder="Partenaire / Sponsor"
            className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Catégorie (Promo, Sponsor, Teaser...)"
            className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
        </div>

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Message promotionnel..."
          className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white resize-none"
        />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="Lien externe (https://... optionnel)"
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="Texte bouton (ex: Découvrir)"
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              max={60}
              value={skipAfterSec}
              onChange={(e) => setSkipAfterSec(e.target.value)}
              title="Secondes avant bouton Passer"
              placeholder="Skip (s)"
              className="px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
            <input
              type="number"
              min={3}
              max={120}
              value={displayDurationSec}
              onChange={(e) => setDisplayDurationSec(e.target.value)}
              title="Durée d’affichage photo (secondes)"
              placeholder="Photo (s)"
              className="px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={useSchedule}
            onChange={(e) => setUseSchedule(e.target.checked)}
            className="accent-[#1db954]"
          />
          <CalendarClock className="w-3.5 h-3.5 text-[#1db954]" />
          Programmer un créneau précis (dates, jours, heures)
        </label>

        {useSchedule && (
          <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 space-y-2 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="px-2 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-white" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {DAY_LABELS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() =>
                    setDaysOfWeek((prev) =>
                      prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                    )
                  }
                  className={`px-2 py-0.5 rounded-full font-bold cursor-pointer ${
                    daysOfWeek.includes(d.id) ? 'bg-[#1db954] text-black' : 'bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {d.short}
                </button>
              ))}
              <input type="time" value={dailyStartHour} onChange={(e) => setDailyStartHour(e.target.value)} className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <span className="text-zinc-500">→</span>
              <input type="time" value={dailyEndHour} onChange={(e) => setDailyEndHour(e.target.value)} className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-white" />
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-white">
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {mediaType === 'video' ? (
            <>
              <input
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Lien vidéo MP4/WebM (optionnel)"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 border border-dashed border-zinc-700 hover:border-[#1db954] text-xs text-zinc-200 cursor-pointer">
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <Video className="w-4 h-4 text-[#1db954]" />
                {videoFile ? videoFile.name : 'Importer un fichier vidéo'}
              </label>
            </>
          ) : (
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 border border-dashed border-zinc-700 hover:border-[#1db954] text-xs text-zinc-200 cursor-pointer">
              <input type="file" accept="image/*" onChange={handlePickPhoto} className="hidden" />
              <ImagePlus className="w-4 h-4 text-[#1db954]" />
              {imageDataUrl ? 'Photo prête' : 'Importer une photo promo'}
            </label>
          )}
          <button
            type="submit"
            disabled={saving}
            className="ml-auto inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Publication...' : 'Publier'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sortedVideos.map((v, idx) => {
          const stats = computeMetricsStats(v.metrics);
          const evalRes = evaluatePromoVideoSchedule(v);
          return (
            <div
              key={v.id}
              className="bg-[#121212] border border-zinc-800 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start gap-3">
                {v.imageDataUrl || v.posterDataUrl ? (
                  <img
                    src={v.imageDataUrl || v.posterDataUrl}
                    alt={v.title}
                    className="w-24 h-16 rounded-lg object-cover border border-zinc-800 shrink-0"
                  />
                ) : (
                  <div className="w-24 h-16 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5 text-zinc-600" />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-[11px] font-semibold text-[#1db954]">
                    #{idx + 1} · {v.category || 'Promo'} · {v.sponsorName || 'Sonora'} ·{' '}
                    {v.mediaType === 'image' && !v.videoLocalKey && !v.videoUrl ? 'Photo' : 'Vidéo'}
                  </p>
                  <h3 className="text-sm font-bold text-white truncate">{v.title}</h3>
                  {v.description && (
                    <p className="text-xs text-zinc-400 line-clamp-2">{v.description}</p>
                  )}
                  <p className="text-[11px] text-zinc-300 font-mono flex items-center gap-1.5 pt-0.5">
                    <BarChart3 className="w-3 h-3 text-[#1db954]" />
                    {stats.views} vues · {stats.completedViews} compl. · {stats.clicks} clics (CTR {stats.ctr.toFixed(1)}%)
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {v.showOnLaunch ? 'Plein écran ouverture ON' : 'Accueil uniquement'} ·{' '}
                    {evalRes.eligible ? 'Actif maintenant' : `Inactif (${evalRes.reason})`}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    title="Monter"
                    className="p-1 rounded bg-zinc-900 text-zinc-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === sortedVideos.length - 1}
                    title="Descendre"
                    className="p-1 rounded bg-zinc-900 text-zinc-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => openFullPreview(v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#1db954] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Plein écran
                  </button>
                  <button
                    onClick={() => onSaveVideo({ ...v, showOnLaunch: !v.showOnLaunch })}
                    className={`text-xs font-semibold cursor-pointer ${
                      v.showOnLaunch ? 'text-[#FFB800]' : 'text-zinc-500'
                    }`}
                  >
                    {v.showOnLaunch ? 'Ouverture ON' : 'Ouverture OFF'}
                  </button>
                  <button
                    onClick={() => onSaveVideo({ ...v, isActive: !v.isActive })}
                    className={`text-xs font-semibold cursor-pointer ${
                      v.isActive ? 'text-[#1db954]' : 'text-zinc-500'
                    }`}
                  >
                    {v.isActive ? 'Visible' : 'Masquée'}
                  </button>
                  {isSafeExternalUrl(v.targetUrl) && (
                    <a
                      href={v.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11px] text-sky-400 hover:underline"
                    >
                      Lien <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <button
                  onClick={() => onDeleteVideo(v.id)}
                  className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Supprimer
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {previewQueue && (
        <LaunchAdOverlay
          queue={previewQueue}
          isPreview
          onTrackEvent={() => {}}
          onClose={() => setPreviewQueue(null)}
        />
      )}
    </div>
  );
};

/* ------------------------- 3. MUSIC STYLES & FUTURE STYLES ------------------------- */
export const AdminStylesPanel: React.FC<{
  styles: MusicStyle[];
  onSaveStyle: (style: MusicStyle) => Promise<void>;
  onDeleteStyle: (id: string) => Promise<void>;
}> = ({ styles, onSaveStyle, onDeleteStyle }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Futurs Styles');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState('#1db954');
  const [isUpcoming, setIsUpcoming] = useState(true);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const safeId = `style_${name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 40)}_${Date.now().toString(36).slice(-3)}`;
    await onSaveStyle({
      id: safeId,
      name: name.trim().slice(0, 80),
      category: category.trim().slice(0, 60),
      description: description.trim().slice(0, 260),
      accentColor,
      isUpcoming,
      isActive: true,
      sortOrder: styles.length + 1,
    });
    setName('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Music className="w-5 h-5 text-[#1db954]" />
          Styles Musicaux & Styles Futurs ({styles.length})
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Les artistes choisissent parmi ce catalogue complet lors de la publication. Ajoutez ici les nouveaux styles musicaux prêts pour l’avenir.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-[#121212] border border-zinc-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center"
      >
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nom du nouveau style *"
          className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
        />
        <input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Famille / Région"
          className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description courte"
          className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
        />
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <input
            type="color"
            value={accentColor}
            onChange={(e) => setAccentColor(e.target.value)}
            className="w-8 h-8 rounded bg-zinc-950 border border-zinc-800 p-0.5 cursor-pointer"
          />
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isUpcoming}
              onChange={(e) => setIsUpcoming(e.target.checked)}
              className="accent-[#1db954]"
            />
            Style futur
          </label>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {styles.map((st) => (
          <div
            key={st.id}
            className="bg-[#121212] border border-zinc-800 rounded-xl p-3.5 flex items-start justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: st.accentColor || '#1db954' }}
                />
                <p className="text-sm font-bold text-white truncate">{st.name}</p>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                {st.category || 'Style'} {st.isUpcoming ? '· À venir' : '· Actif'}
              </p>
              {st.description && (
                <p className="text-[11px] text-zinc-500 mt-1 line-clamp-1">{st.description}</p>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => onSaveStyle({ ...st, isUpcoming: !st.isUpcoming })}
                title="Basculer Actif / À venir"
                className="text-[10px] px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-300 cursor-pointer"
              >
                {st.isUpcoming ? 'Activer' : 'Futur'}
              </button>
              <button
                onClick={() => onDeleteStyle(st.id)}
                className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------------- 4. LOGO & BRANDING ------------------------- */
export const AdminBrandingPanel: React.FC<{
  brand: BrandConfig;
  onSaveBrand: (brand: BrandConfig) => Promise<void>;
}> = ({ brand, onSaveBrand }) => {
  const [draft, setDraft] = useState<BrandConfig>(brand);
  const [saving, setSaving] = useState(false);

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToDataUrl(file, 400, 0.85);
    setDraft((prev) => ({ ...prev, logoDataUrl: compressed }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveBrand({
        ...draft,
        brandName: draft.brandName.trim() || 'Sonora',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-2xl">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Palette className="w-5 h-5 text-[#1db954]" />
          Logo & Identité de Sonora
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Personnalisez le logo, le slogan, la forme et les couleurs de la plateforme. Les changements s’appliquent instantanément sur toute l’interface.
        </p>
      </div>

      <div className="bg-[#121212] border border-zinc-800 rounded-xl p-6 flex items-center justify-between gap-4">
        <BrandLogo brand={draft} size="lg" showName showTagline />
        <span className="text-xs text-zinc-500">Aperçu en direct</span>
      </div>

      <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-300 block mb-1">Nom de la plateforme</label>
            <input
              value={draft.brandName}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-300 block mb-1">Slogan</label>
            <input
              value={draft.tagline || ''}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Couleur fond</label>
            <input
              type="color"
              value={draft.logoBgColor}
              onChange={(e) => setDraft({ ...draft, logoBgColor: e.target.value })}
              className="w-full h-10 rounded-lg bg-zinc-950 border border-zinc-800 p-1 cursor-pointer"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Couleur icône</label>
            <input
              type="color"
              value={draft.logoIconColor}
              onChange={(e) => setDraft({ ...draft, logoIconColor: e.target.value })}
              className="w-full h-10 rounded-lg bg-zinc-950 border border-zinc-800 p-1 cursor-pointer"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Forme</label>
            <select
              value={draft.logoShape}
              onChange={(e) =>
                setDraft({ ...draft, logoShape: e.target.value as BrandConfig['logoShape'] })
              }
              className="w-full h-10 px-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
            >
              <option value="circle">Cercle</option>
              <option value="rounded">Arrondi</option>
              <option value="diamond">Losange</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Icône</label>
            <select
              value={draft.logoIcon}
              onChange={(e) =>
                setDraft({ ...draft, logoIcon: e.target.value as BrandConfig['logoIcon'] })
              }
              className="w-full h-10 px-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
            >
              <option value="music">Notes</option>
              <option value="disc">Vinyle</option>
              <option value="radio">Radio</option>
              <option value="sparkles">Étoiles</option>
              <option value="zap">Éclair</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 cursor-pointer hover:border-[#1db954]">
            <input type="file" accept="image/*" onChange={handleUploadLogo} className="hidden" />
            <ImagePlus className="w-4 h-4 text-[#1db954]" />
            Importer mon propre logo (PNG/JPG)
          </label>
          {draft.logoDataUrl && (
            <button
              type="button"
              onClick={() => setDraft({ ...draft, logoDataUrl: undefined })}
              className="text-xs text-rose-400 hover:underline cursor-pointer"
            >
              Revenir à l’icône vectorielle
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-sm cursor-pointer"
        >
          {saving ? 'Application...' : 'Appliquer le logo sur toute la plateforme'}
        </button>
      </div>
    </form>
  );
};

/* ------------------------- 5. CO-ADMIN DELEGATION ------------------------- */
const ROLE_PRESET_LABELS: Record<AdminRolePreset, string> = {
  super_admin: 'Super Admin (tout accès)',
  finance_agent: 'Agent financier (paiements & reversements)',
  support_moderator: 'Modérateur support (vérif. & tickets)',
};

export const AdminCoAdminsPanel: React.FC<{
  invites: AdminInvite[];
  primaryAdminEmail: string;
  onAddInvite: (email: string, label: string, rolePreset?: AdminRolePreset) => Promise<void>;
  onDeleteInvite: (emailKey: string) => Promise<void>;
}> = ({ invites, primaryAdminEmail, onAddInvite, onDeleteInvite }) => {
  const [email, setEmail] = useState('');
  const [label, setLabel] = useState('');
  const [rolePreset, setRolePreset] = useState<AdminRolePreset>('finance_agent');
  const [adding, setAdding] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setAdding(true);
    try {
      await onAddInvite(
        email.trim().toLowerCase(),
        label.trim() || ROLE_PRESET_LABELS[rolePreset],
        rolePreset
      );
      setEmail('');
      setLabel('');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#1db954]" />
          Co-Administrateurs, Agents Financiers & Permissions
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Déléguez l’accès selon le rôle : validation financière complète, modération support ou contrôle total. Les opérations critiques (validation finale, reversements, exports) sont réservées aux rôles Finance & Super Admin.
        </p>
      </div>

      <div className="bg-[#0e2a18]/50 border border-[#1db954]/40 rounded-xl p-4 text-xs text-zinc-200">
        <strong>Administrateur principal :</strong> {primaryAdminEmail} — Super Admin permanent (accès illimité & audit financier).
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#121212] border border-zinc-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-[1fr_160px_190px_auto] gap-3"
      >
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail du collaborateur *"
          className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
        />
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Libellé (ex: Trésorier)"
          className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
        />
        <select
          value={rolePreset}
          onChange={(e) => setRolePreset(e.target.value as AdminRolePreset)}
          className="px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
        >
          <option value="super_admin">Super Admin</option>
          <option value="finance_agent">Agent financier</option>
          <option value="support_moderator">Modérateur support</option>
        </select>
        <button
          type="submit"
          disabled={adding}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          Autoriser
        </button>
      </form>

      <div className="space-y-2">
        {invites.length === 0 ? (
          <p className="text-xs text-zinc-500">Aucun collaborateur ajouté pour le moment.</p>
        ) : (
          invites.map((inv) => {
            const key = inv.email.toLowerCase();
            const preset = inv.rolePreset || 'super_admin';
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-3 bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{inv.email}</p>
                  <p className="text-xs text-[#1db954]">
                    {inv.label || 'Co-Administrateur'} ·{' '}
                    <span className="text-zinc-400">{ROLE_PRESET_LABELS[preset]}</span>
                  </p>
                </div>
                <button
                  onClick={() => onDeleteInvite(key)}
                  className="text-xs text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Retirer
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ------------------------- 6. ADMIN <-> USER MESSAGING (WHATSAPP STYLE) ------------------------- */
function getAdminMsgMs(createdAt: unknown): number {
  if (typeof createdAt === 'object' && createdAt && 'toMillis' in createdAt) {
    return (createdAt as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function formatWaHour(createdAt: unknown): string {
  const ms = getAdminMsgMs(createdAt);
  if (!ms) return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export const AdminMessagesPanel: React.FC<{
  users: UserProfile[];
  messages: AdminMessage[];
  onSendMessage: (targetUser: { uid: string; email: string; name: string }, body: string) => Promise<void>;
}> = ({ users, messages, onSendMessage }) => {
  const [selectedUid, setSelectedUid] = useState<string>(users[0]?.uid || '');
  const [contactSearch, setContactSearch] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const conversations = useMemo(() => {
    const map = new Map<
      string,
      { uid: string; name: string; email: string; count: number; lastText: string; lastMs: number; unread: number }
    >();
    users.forEach((u) => {
      map.set(u.uid, {
        uid: u.uid,
        name: u.displayName || u.artistName || u.email,
        email: u.email,
        count: 0,
        lastText: '',
        lastMs: 0,
        unread: 0,
      });
    });
    messages.forEach((m) => {
      const ms = getAdminMsgMs(m.createdAt);
      const isUnread = m.senderRole === 'user' && m.readByAdmin === false;
      const existing = map.get(m.userId);
      if (existing) {
        existing.count += 1;
        if (isUnread) existing.unread += 1;
        if (ms >= existing.lastMs) {
          existing.lastMs = ms;
          existing.lastText = m.body;
        }
      } else {
        map.set(m.userId, {
          uid: m.userId,
          name: m.userName || m.userEmail || 'Utilisateur',
          email: m.userEmail || '',
          count: 1,
          lastText: m.body,
          lastMs: ms,
          unread: isUnread ? 1 : 0,
        });
      }
    });
    const list = Array.from(map.values()).sort((a, b) => b.lastMs - a.lastMs);
    const q = contactSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    );
  }, [users, messages, contactSearch]);

  const activeUid = selectedUid || conversations[0]?.uid || '';
  const activeUser = conversations.find((c) => c.uid === activeUid);

  const thread = useMemo(
    () =>
      messages
        .filter((m) => m.userId === activeUid)
        .sort((a, b) => getAdminMsgMs(a.createdAt) - getAdminMsgMs(b.createdAt)),
    [messages, activeUid]
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !body.trim()) return;
    setSending(true);
    try {
      await onSendMessage(
        { uid: activeUser.uid, email: activeUser.email, name: activeUser.name },
        body.trim()
      );
      setBody('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-[#222d34] bg-[#111b21] grid grid-cols-1 md:grid-cols-[290px_1fr] min-h-[500px] shadow-xl">
      {/* WhatsApp Left Contacts Pane */}
      <div className="border-r border-[#2a3942] flex flex-col bg-[#111b21] max-h-[540px]">
        <div className="h-14 px-4 bg-[#202c33] border-b border-[#2a3942] flex items-center justify-between shrink-0">
          <span className="text-sm font-semibold text-[#e9edef] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#00a884]" />
            Discussions
          </span>
          <span className="text-[11px] text-[#8696a0] tabular-nums">{conversations.length}</span>
        </div>
        <div className="p-2 border-b border-[#222d34]">
          <input
            value={contactSearch}
            onChange={(e) => setContactSearch(e.target.value)}
            placeholder="Rechercher un membre..."
            className="w-full px-3 py-1.5 rounded-lg bg-[#202c33] text-xs text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />
        </div>
        <div className="flex-1 overflow-y-auto sonora-scroll divide-y divide-[#222d34]/70">
          {conversations.length === 0 ? (
            <p className="text-xs text-[#8696a0] p-4 text-center">Aucun membre trouvé.</p>
          ) : (
            conversations.map((c) => {
              const selected = activeUid === c.uid;
              return (
                <button
                  key={c.uid}
                  onClick={() => setSelectedUid(c.uid)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#005c4b] text-[#e9edef] font-bold text-xs flex items-center justify-center shrink-0">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-[#e9edef] truncate">{c.name}</p>
                      {c.lastMs > 0 && (
                        <span className="text-[10px] text-[#8696a0] shrink-0">
                          {new Date(c.lastMs).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-[11px] text-[#8696a0] truncate">
                        {c.lastText || c.email}
                      </p>
                      {c.unread > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#00a884] text-[#0b141a] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {c.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* WhatsApp Right Active Conversation */}
      <div className="flex flex-col bg-[#0b141a] max-h-[540px]">
        <div className="h-14 px-4 bg-[#202c33] border-b border-[#2a3942] flex items-center gap-3 shrink-0">
          {activeUser ? (
            <>
              <div className="w-9 h-9 rounded-full bg-[#00a884] text-[#0b141a] font-bold text-xs flex items-center justify-center shrink-0">
                {activeUser.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#e9edef] truncate">{activeUser.name}</p>
                <p className="text-[11px] text-[#8696a0] truncate">{activeUser.email}</p>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#8696a0]">Sélectionnez une discussion</p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto sonora-scroll wa-chat-bg px-4 md:px-6 py-4 space-y-2">
          {thread.length === 0 ? (
            <div className="flex justify-center pt-10">
              <span className="px-4 py-2 rounded-lg bg-[#182229] text-xs text-[#8696a0] border border-[#2a3942]">
                Aucun message encore dans cette conversation.
              </span>
            </div>
          ) : (
            thread.map((m) => {
              const isAdminMsg = m.senderRole === 'admin';
              return (
                <div
                  key={m.id}
                  className={`flex ${isAdminMsg ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] px-3 py-1.5 text-[13px] leading-snug shadow-sm ${
                      isAdminMsg
                        ? 'bg-[#005c4b] text-[#e9edef] rounded-lg rounded-tr-none'
                        : 'bg-[#202c33] text-[#e9edef] rounded-lg rounded-tl-none'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words pr-10">{m.body}</p>
                    <div className="flex items-center justify-end gap-1 -mt-0.5 text-[10px] text-[#8696a0] select-none">
                      <span>{formatWaHour(m.createdAt)}</span>
                      {isAdminMsg && (
                        <CheckCheck
                          className={`w-3.5 h-3.5 ${
                            m.readByUser ? 'text-[#53bdeb]' : 'text-[#8696a0]'
                          }`}
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleSend}
          className="px-3 py-2.5 bg-[#202c33] border-t border-[#2a3942] flex items-center gap-2.5 shrink-0"
        >
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Répondre..."
            className="flex-1 px-4 py-2 rounded-lg bg-[#2a3942] text-sm text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
          />
          <button
            type="submit"
            disabled={sending || !activeUser || !body.trim()}
            aria-label="Envoyer"
            className="w-9 h-9 rounded-full bg-[#00a884] hover:bg-[#06cf9c] text-[#0b141a] flex items-center justify-center cursor-pointer disabled:opacity-40 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

/* ------------------------- 7. ARTIST VERIFICATIONS (SPOTIFY STYLE) ------------------------- */
export const AdminVerificationsPanel: React.FC<{
  verifications: ArtistVerification[];
  onReview: (
    req: ArtistVerification,
    decision: 'approved' | 'rejected' | 'suspended',
    note: string
  ) => Promise<void>;
}> = ({ verifications, onReview }) => {
  const [notes, setNotes] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <BadgeCheck className="w-5 h-5 text-sky-400" />
          Certification des Artistes & Vendeurs
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Vérifiez l’identité, les coordonnées et les droits avant d’autoriser la vente payante. Approbation, refus motivé, suspension et historique complet.
        </p>
      </div>

      {verifications.length === 0 ? (
        <p className="text-xs text-zinc-500">Aucune demande de certification artiste pour le moment.</p>
      ) : (
        <div className="space-y-3">
          {verifications.map((req) => (
            <div
              key={req.id}
              className="bg-[#121212] border border-zinc-800 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{req.stageName}</h3>
                    <span className="text-[11px] font-semibold text-zinc-400">
                      ({req.realName})
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        req.status === 'approved'
                          ? 'text-[#1db954]'
                          : req.status === 'rejected'
                            ? 'text-rose-400'
                            : req.status === 'suspended'
                              ? 'text-orange-400'
                              : 'text-amber-400'
                      }`}
                    >
                      ·{' '}
                      {req.status === 'approved'
                        ? 'Certifié'
                        : req.status === 'rejected'
                          ? 'Refusé'
                          : req.status === 'suspended'
                            ? 'Suspendu'
                            : 'En attente'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    {req.userEmail} {req.contactPhone ? `· Tél : ${req.contactPhone}` : ''} · {req.primaryStyle} · {req.country}
                  </p>
                  {req.rightsDeclaration && (
                    <p className="text-[11px] text-[#1db954]">Droits commerciaux déclarés</p>
                  )}
                  {req.bio && <p className="text-xs text-zinc-300">{req.bio}</p>}
                  {req.adminNote && (
                    <p className="text-[11px] text-amber-300">Note : {req.adminNote}</p>
                  )}
                  {req.suspensionReason && (
                    <p className="text-[11px] text-rose-400">Motif suspension : {req.suspensionReason}</p>
                  )}
                  {req.socialLink && (
                    <a
                      href={req.socialLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
                    >
                      Lien officiel <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {req.proofImagePreview && (
                  <img
                    src={req.proofImagePreview}
                    alt="Justificatif"
                    className="w-28 h-20 object-cover rounded-lg border border-zinc-700"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-800/70">
                <input
                  value={notes[req.id] || ''}
                  onChange={(e) => setNotes({ ...notes, [req.id]: e.target.value })}
                  placeholder="Motif / note admin..."
                  className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                {req.status !== 'approved' && (
                  <button
                    onClick={() => onReview(req, 'approved', notes[req.id] || 'Identité et droits validés.')}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approuver
                  </button>
                )}
                {req.status === 'pending' && (
                  <button
                    onClick={() => onReview(req, 'rejected', notes[req.id] || 'Justificatif insuffisant.')}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold text-xs cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Refuser (motivé)
                  </button>
                )}
                {req.status === 'approved' && (
                  <button
                    onClick={() => onReview(req, 'suspended', notes[req.id] || 'Certification suspendue pour vérification.')}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-xs cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Suspendre
                  </button>
                )}
              </div>

              {req.history && req.history.length > 0 && (
                <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-lg p-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Historique du dossier
                  </p>
                  {req.history.slice(-5).map((h, i) => (
                    <p key={i} className="text-[11px] text-zinc-400">
                      <span className="text-zinc-200 font-semibold">{h.action}</span> ({h.status})
                      {h.note ? ` — ${h.note}` : ''} · {new Date(h.at).toLocaleDateString('fr-FR')}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
