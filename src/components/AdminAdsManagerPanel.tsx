import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Ban,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  ImagePlus,
  ListOrdered,
  Megaphone,
  Pause,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Video,
  XCircle,
} from 'lucide-react';
import {
  AdCampaign,
  AdCatalogOffer,
  AdFormat,
  AdvertiserProfile,
  PromoVideo,
} from '../types';
import {
  AD_FORMAT_LABELS,
  buildOrderedLaunchQueue,
  COMMON_TIMEZONES,
  computeCampaignStats,
  computeMetricsStats,
  DAY_LABELS,
  evaluateCampaignSchedule,
  LaunchPromoItem,
} from '../utils/adScheduler';
import {
  compressImageToDataUrl,
  formatMoney,
  saveLocalVideoBlob,
} from '../utils/mediaStorage';
import { LaunchAdOverlay } from './SponsoredPlacements';

interface AdminAdsManagerPanelProps {
  currencySymbol: string;
  campaigns: AdCampaign[];
  promoVideos?: PromoVideo[];
  offers: AdCatalogOffer[];
  advertisers: AdvertiserProfile[];
  onSaveOffer: (offer: AdCatalogOffer) => Promise<void>;
  onDeleteOffer: (offerId: string) => Promise<void>;
  onCreateAdminCampaign?: (
    payload: Omit<AdCampaign, 'id' | 'advertiserUid' | 'spentAmount' | 'metrics' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateCampaign: (campaignId: string, patch: Partial<AdCampaign>) => Promise<void>;
  onDeleteCampaign: (campaignId: string) => Promise<void>;
  onSaveVideo?: (vid: PromoVideo) => Promise<void>;
  onToggleVerifyAdvertiser: (adv: AdvertiserProfile, verified: boolean) => Promise<void>;
}

export const AdminAdsManagerPanel: React.FC<AdminAdsManagerPanelProps> = ({
  currencySymbol,
  campaigns,
  promoVideos = [],
  offers,
  advertisers,
  onSaveOffer,
  onDeleteOffer,
  onCreateAdminCampaign,
  onUpdateCampaign,
  onDeleteCampaign,
  onSaveVideo,
  onToggleVerifyAdvertiser,
}) => {
  const [subTab, setSubTab] = useState<'rotation' | 'campaigns' | 'catalog' | 'advertisers'>('rotation');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [quoteAmtById, setQuoteAmtById] = useState<Record<string, string>>({});
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rsStartDate, setRsStartDate] = useState('');
  const [rsStartTime, setRsStartTime] = useState('');
  const [rsEndDate, setRsEndDate] = useState('');
  const [rsEndTime, setRsEndTime] = useState('');
  const [rsDailyStart, setRsDailyStart] = useState('00:00');
  const [rsDailyEnd, setRsDailyEnd] = useState('23:59');
  const [rsDays, setRsDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [rsTz, setRsTz] = useState('Africa/Abidjan');
  const [rsSkipSec, setRsSkipSec] = useState('5');
  const [rsDisplaySec, setRsDisplaySec] = useState('10');
  const [previewQueue, setPreviewQueue] = useState<LaunchPromoItem[] | null>(null);

  // Direct admin campaign creator (sponsor/partner launch video or photo)
  const [showNewForm, setShowNewForm] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const [newTitle, setNewTitle] = useState('');
  const [newSponsor, setNewSponsor] = useState('Sponsor Officiel');
  const [newDesc, setNewDesc] = useState('');
  const [newFormat, setNewFormat] = useState<AdFormat>('app_launch_video');
  const [newUrl, setNewUrl] = useState('');
  const [newCta, setNewCta] = useState('Découvrir');
  const [newBudget, setNewBudget] = useState('0');
  const [newSkipSec, setNewSkipSec] = useState('5');
  const [newDisplaySec, setNewDisplaySec] = useState('10');
  const [newStartDate, setNewStartDate] = useState(today);
  const [newStartTime, setNewStartTime] = useState('00:00');
  const [newEndDate, setNewEndDate] = useState(nextMonth);
  const [newEndTime, setNewEndTime] = useState('23:59');
  const [newDailyStart, setNewDailyStart] = useState('00:00');
  const [newDailyEnd, setNewDailyEnd] = useState('23:59');
  const [newDays, setNewDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [newTz, setNewTz] = useState('Africa/Abidjan');
  const [newImageDataUrl, setNewImageDataUrl] = useState('');
  const [newVideoFile, setNewVideoFile] = useState<File | null>(null);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [creatingCamp, setCreatingCamp] = useState(false);

  // Offer creator
  const [offerName, setOfferName] = useState('');
  const [offerFormat, setOfferFormat] = useState<AdFormat>('home_sponsored');
  const [offerPrice, setOfferPrice] = useState('25000');
  const [offerDays, setOfferDays] = useState('7');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerCpm, setOfferCpm] = useState('800');
  const [offerCpc, setOfferCpc] = useState('45');

  const sortedCampaigns = useMemo(
    () => [...campaigns].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)),
    [campaigns]
  );

  const liveQueue = useMemo(
    () => buildOrderedLaunchQueue(campaigns, promoVideos),
    [campaigns, promoVideos]
  );

  const agg = useMemo(() => {
    const campAgg = campaigns.reduce(
      (a, c) => {
        const s = computeCampaignStats(c);
        a.impressions += s.impressions;
        a.views += s.views;
        a.completedViews += s.completedViews;
        a.clicks += s.clicks;
        a.spent += s.spentAmount;
        a.conversions += s.conversions;
        return a;
      },
      { impressions: 0, views: 0, completedViews: 0, clicks: 0, spent: 0, conversions: 0 }
    );
    const vidAgg = promoVideos.reduce(
      (a, v) => {
        const s = computeMetricsStats(v.metrics);
        a.impressions += s.impressions;
        a.views += s.views;
        a.completedViews += s.completedViews;
        a.clicks += s.clicks;
        return a;
      },
      { impressions: 0, views: 0, completedViews: 0, clicks: 0 }
    );
    return {
      impressions: campAgg.impressions + vidAgg.impressions,
      views: campAgg.views + vidAgg.views,
      completedViews: campAgg.completedViews + vidAgg.completedViews,
      clicks: campAgg.clicks + vidAgg.clicks,
      conversions: campAgg.conversions,
      spent: campAgg.spent,
    };
  }, [campaigns, promoVideos]);

  const handleMoveQueueItem = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= liveQueue.length) return;
    const reordered = [...liveQueue];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);

    await Promise.all(
      reordered.map((it, pos) => {
        const nextOrder = (pos + 1) * 10;
        if (it.kind === 'campaign' && it.campaign) {
          return onUpdateCampaign(it.id, { sortOrder: nextOrder });
        }
        if (it.kind === 'promo_video' && it.promoVideo && onSaveVideo) {
          return onSaveVideo({ ...it.promoVideo, sortOrder: nextOrder });
        }
        return Promise.resolve();
      })
    );
  };

  const handleMoveCampaign = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= sortedCampaigns.length) return;
    const a = sortedCampaigns[idx];
    const b = sortedCampaigns[targetIdx];
    const orderA = (targetIdx + 1) * 10;
    const orderB = (idx + 1) * 10;
    await Promise.all([
      onUpdateCampaign(a.id, { sortOrder: orderA }),
      onUpdateCampaign(b.id, { sortOrder: orderB }),
    ]);
  };

  const handleCreateDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateAdminCampaign || !newTitle.trim()) return;
    setCreatingCamp(true);
    try {
      let videoLocalKey: string | undefined;
      if (newVideoFile) {
        videoLocalKey = `admad_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        await saveLocalVideoBlob(videoLocalKey, newVideoFile);
      }
      const maxOrder = liveQueue.reduce((m, x) => Math.max(m, x.sortOrder), 0);
      await onCreateAdminCampaign({
        advertiserName: newSponsor.trim().slice(0, 120) || 'Sonora Officiel',
        advertiserEmail: 'admin@sonora',
        title: newTitle.trim().slice(0, 120),
        description: newDesc.trim().slice(0, 600),
        format: newFormat,
        ctaLabel: newCta.trim().slice(0, 60) || 'Découvrir',
        targetUrl: newUrl.trim().slice(0, 500),
        mediaType: videoLocalKey || newVideoUrl.trim() ? 'video' : 'image',
        ...(newImageDataUrl ? { mediaDataUrl: newImageDataUrl } : {}),
        ...(videoLocalKey ? { videoLocalKey } : {}),
        ...(newVideoUrl.trim() ? { videoUrl: newVideoUrl.trim().slice(0, 500) } : {}),
        status: 'active',
        paymentStatus: 'paid',
        budget: Math.max(0, Number(newBudget) || 0),
        cpmRate: 0,
        cpcRate: 0,
        startDate: newStartDate,
        startTime: newStartTime,
        endDate: newEndDate,
        endTime: newEndTime,
        daysOfWeek: newDays.length > 0 ? newDays : [0, 1, 2, 3, 4, 5, 6],
        dailyStartHour: newDailyStart,
        dailyEndHour: newDailyEnd,
        timezone: newTz,
        sortOrder: maxOrder + 10,
        skipAfterSec: Math.max(0, Math.min(60, Number(newSkipSec) || 5)),
        displayDurationSec: Math.max(3, Math.min(120, Number(newDisplaySec) || 10)),
      });
      setNewTitle('');
      setNewDesc('');
      setNewUrl('');
      setNewImageDataUrl('');
      setNewVideoFile(null);
      setNewVideoUrl('');
      setShowNewForm(false);
    } finally {
      setCreatingCamp(false);
    }
  };

  const handleAddOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerName.trim()) return;
    await onSaveOffer({
      id: `ad_offer_${Date.now()}`,
      name: offerName.trim().slice(0, 120),
      format: offerFormat,
      description: offerDesc.trim().slice(0, 500),
      basePrice: Math.max(0, Number(offerPrice) || 0),
      durationDays: Math.max(1, Number(offerDays) || 7),
      cpmRate: Math.max(0, Number(offerCpm) || 0),
      cpcRate: Math.max(0, Number(offerCpc) || 0),
      includedPlacements: [AD_FORMAT_LABELS[offerFormat].placement],
      isActive: true,
      sortOrder: offers.length + 1,
    });
    setOfferName('');
    setOfferDesc('');
  };

  const openReschedule = (c: AdCampaign) => {
    setRescheduleId(c.id);
    setRsStartDate(c.startDate);
    setRsStartTime(c.startTime);
    setRsEndDate(c.endDate);
    setRsEndTime(c.endTime);
    setRsDailyStart(c.dailyStartHour || '00:00');
    setRsDailyEnd(c.dailyEndHour || '23:59');
    setRsDays(Array.isArray(c.daysOfWeek) && c.daysOfWeek.length ? c.daysOfWeek : [0, 1, 2, 3, 4, 5, 6]);
    setRsTz(c.timezone || 'Africa/Abidjan');
    setRsSkipSec(String(c.skipAfterSec ?? 5));
    setRsDisplaySec(String(c.displayDurationSec ?? 10));
  };

  const handleSaveReschedule = async (c: AdCampaign) => {
    await onUpdateCampaign(c.id, {
      startDate: rsStartDate,
      startTime: rsStartTime,
      endDate: rsEndDate,
      endTime: rsEndTime,
      dailyStartHour: rsDailyStart,
      dailyEndHour: rsDailyEnd,
      daysOfWeek: rsDays.length > 0 ? rsDays : [0, 1, 2, 3, 4, 5, 6],
      timezone: rsTz,
      skipAfterSec: Math.max(0, Math.min(60, Number(rsSkipSec) || 5)),
      displayDurationSec: Math.max(3, Math.min(120, Number(rsDisplaySec) || 10)),
      status: c.paymentStatus === 'paid' ? 'active' : c.status,
    });
    setRescheduleId(null);
  };

  const handleSendAdminQuote = async (c: AdCampaign) => {
    const text = (noteById[c.id] || '').trim();
    if (!text) return;
    const amt = quoteAmtById[c.id] ? Number(quoteAmtById[c.id]) : undefined;
    const nextHist = [
      ...(c.quoteHistory || []),
      {
        senderRole: 'admin' as const,
        senderName: 'Administration Sonora',
        text,
        ...(amt && amt > 0 ? { proposedAmount: amt } : {}),
        at: new Date().toISOString(),
      },
    ].slice(-50);
    await onUpdateCampaign(c.id, {
      quoteHistory: nextHist,
      ...(amt && amt > 0 ? { quoteAmount: amt, budget: amt } : {}),
      status: 'awaiting_payment',
    });
    setNoteById((p) => ({ ...p, [c.id]: '' }));
    setQuoteAmtById((p) => ({ ...p, [c.id]: '' }));
  };

  const previewSingleCampaign = (c: AdCampaign) => {
    setPreviewQueue([
      {
        kind: 'campaign',
        id: c.id,
        sortOrder: c.sortOrder ?? 10,
        title: c.title,
        sponsorName: c.advertiserName,
        description: c.description,
        ctaLabel: c.ctaLabel || 'Découvrir',
        targetUrl: c.targetUrl,
        mediaType: c.videoLocalKey || c.videoUrl ? 'video' : 'image',
        imageDataUrl: c.mediaDataUrl,
        videoLocalKey: c.videoLocalKey,
        videoUrl: c.videoUrl,
        skipAfterSec: 0,
        displayDurationSec: Math.max(3, Math.min(120, c.displayDurationSec ?? 10)),
        campaign: c,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#FFB800]" />
            Publicités, Programmation en Ordre & Statistiques Temps Réel
          </h2>
          <p className="text-xs text-purple-200/60 mt-1">
            Organisez l’ordre exact de passage en plein écran à l’ouverture (vidéos courtes ou photos), programmez les créneaux horaires et suivez chaque vue en direct.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'rotation', label: `Ordre plein écran (${liveQueue.length})`, icon: ListOrdered },
              { id: 'campaigns', label: `Campagnes (${campaigns.length})`, icon: Megaphone },
              { id: 'catalog', label: `Catalogue Pub (${offers.length})`, icon: Plus },
              { id: 'advertisers', label: `Partenaires (${advertisers.length})`, icon: Building2 },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  subTab === t.id
                    ? 'bg-[#8B2DF5] text-white'
                    : 'bg-[#17112B] text-purple-200/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Global real-time metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        {[
          { label: 'Impressions live', val: agg.impressions.toLocaleString('fr-FR') },
          { label: 'Vues promo + pub', val: agg.views.toLocaleString('fr-FR') },
          { label: 'Vues complètes', val: agg.completedViews.toLocaleString('fr-FR') },
          { label: 'Clics liens', val: agg.clicks.toLocaleString('fr-FR') },
          { label: 'Conversions', val: agg.conversions.toLocaleString('fr-FR') },
          { label: 'Dépenses pub', val: formatMoney(agg.spent, currencySymbol) },
        ].map((k) => (
          <div key={k.label} className="bg-[#130E24] border border-[#241B40] rounded-xl p-3">
            <p className="text-[11px] text-purple-200/55">{k.label}</p>
            <p className="text-lg font-mono font-extrabold text-white tabular-nums mt-0.5">{k.val}</p>
          </div>
        ))}
      </div>

      {/* 0. ORDERED FULL-SCREEN ROTATION QUEUE */}
      {subTab === 'rotation' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#130E24] border border-[#3B266D] rounded-2xl p-4">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-white flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-[#FFB800]" />
                Séquence de passage automatique à l’entrée de Sonora
              </p>
              <p className="text-xs text-purple-200/65">
                Les éléments ci-dessous s’affichent en plein écran dans cet ordre précis dès qu’un utilisateur ouvre l’application (sans jamais couper une musique en cours).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {liveQueue.length > 0 && (
                <button
                  onClick={() => setPreviewQueue(liveQueue)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8B2DF5] text-white text-xs font-bold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Lancer l’aperçu plein écran
                </button>
              )}
              {onCreateAdminCampaign && (
                <button
                  onClick={() => {
                    setSubTab('campaigns');
                    setShowNewForm(true);
                  }}
                  className="btn-sunset px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Programmer une pub
                </button>
              )}
            </div>
          </div>

          {liveQueue.length === 0 ? (
            <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-6 text-center space-y-2">
              <p className="text-sm font-bold text-white">Aucune publicité ni vidéo programmée pour l’ouverture</p>
              <p className="text-xs text-purple-200/60">
                Ajoutez une campagne plein écran dans l’onglet « Campagnes » ou activez « Afficher en plein écran à l’ouverture » sur une vidéo ou photo dans l’onglet « Vidéos ».
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {liveQueue.map((item, idx) => {
                const stats =
                  item.kind === 'campaign' && item.campaign
                    ? computeCampaignStats(item.campaign)
                    : computeMetricsStats(item.promoVideo?.metrics);
                return (
                  <div
                    key={`${item.kind}:${item.id}`}
                    className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4 flex flex-wrap items-center gap-4"
                  >
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <span className="w-8 h-8 rounded-full bg-[#FFB800]/20 border border-[#FFB800]/40 text-[#FFB800] font-mono font-extrabold text-xs flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleMoveQueueItem(idx, -1)}
                          disabled={idx === 0}
                          title="Monter"
                          className="p-1 rounded bg-[#1F1738] text-purple-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveQueueItem(idx, 1)}
                          disabled={idx === liveQueue.length - 1}
                          title="Descendre"
                          className="p-1 rounded bg-[#1F1738] text-purple-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {item.imageDataUrl || item.posterDataUrl ? (
                      <img
                        src={item.imageDataUrl || item.posterDataUrl}
                        alt={item.title}
                        className="w-24 h-14 rounded-lg object-cover border border-[#3B266D] shrink-0"
                      />
                    ) : (
                      <div className="w-24 h-14 rounded-lg bg-[#0D081C] border border-[#2C2050] flex items-center justify-center shrink-0">
                        <Video className="w-5 h-5 text-[#A855F7]" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-white truncate">{item.title}</h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-purple-100">
                          {item.kind === 'campaign' ? 'Campagne Sponsor' : 'Promo Officielle'} · {item.mediaType === 'video' ? 'Vidéo' : 'Photo'}
                        </span>
                      </div>
                      <p className="text-xs text-purple-200/65">
                        {item.sponsorName} · Skip après {item.skipAfterSec}s
                        {item.mediaType === 'image' ? ` · Durée photo ${item.displayDurationSec}s` : ''}
                      </p>
                      <p className="text-[11px] text-[#1DB954] font-mono">
                        {stats.views} vues · {stats.completedViews} compl. ({stats.completionRate.toFixed(0)}%) · {stats.clicks} clics · CTR {stats.ctr.toFixed(1)}%
                      </p>
                    </div>

                    <button
                      onClick={() => setPreviewQueue([item])}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#241B40] text-white text-xs font-semibold cursor-pointer hover:bg-[#33265A]"
                    >
                      <Eye className="w-3.5 h-3.5" /> Tester
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 1. CAMPAIGNS */}
      {subTab === 'campaigns' && (
        <div className="space-y-4">
          {onCreateAdminCampaign && (
            <div className="flex justify-end">
              <button
                onClick={() => setShowNewForm((s) => !s)}
                className="btn-sunset px-5 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {showNewForm ? 'Fermer le formulaire' : 'Créer & programmer une publicité'}
              </button>
            </div>
          )}

          {showNewForm && onCreateAdminCampaign && (
            <form
              onSubmit={handleCreateDirect}
              className="bg-[#130E24] border border-[#8B2DF5]/50 rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#FFB800]" />
                Programmer une nouvelle publicité sponsor / partenaire (active immédiatement)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Titre de la publicité *"
                  className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
                />
                <input
                  required
                  value={newSponsor}
                  onChange={(e) => setNewSponsor(e.target.value)}
                  placeholder="Nom du sponsor / partenaire *"
                  className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
                />
                <select
                  value={newFormat}
                  onChange={(e) => setNewFormat(e.target.value as AdFormat)}
                  className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
                >
                  {(Object.keys(AD_FORMAT_LABELS) as AdFormat[]).map((f) => (
                    <option key={f} value={f}>
                      {AD_FORMAT_LABELS[f].label}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Texte promotionnel..."
                className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white resize-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="Lien externe (https://...)"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
                />
                <input
                  value={newCta}
                  onChange={(e) => setNewCta(e.target.value)}
                  placeholder="Texte bouton (ex: Voir l'offre)"
                  className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  value={newBudget}
                  onChange={(e) => setNewBudget(e.target.value)}
                  placeholder={`Budget (${currencySymbol})`}
                  className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-purple-200/55">Début</span>
                  <input type="date" value={newStartDate} onChange={(e) => setNewStartDate(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Heure</span>
                  <input type="time" value={newStartTime} onChange={(e) => setNewStartTime(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Fin</span>
                  <input type="date" value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Heure</span>
                  <input type="time" value={newEndTime} onChange={(e) => setNewEndTime(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Skip (s)</span>
                  <input type="number" min={0} max={60} value={newSkipSec} onChange={(e) => setNewSkipSec(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Photo (s)</span>
                  <input type="number" min={3} max={120} value={newDisplaySec} onChange={(e) => setNewDisplaySec(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white" />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Clock className="w-3.5 h-3.5 text-[#A855F7]" />
                {DAY_LABELS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() =>
                      setNewDays((prev) =>
                        prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-full font-bold cursor-pointer ${
                      newDays.includes(d.id) ? 'bg-[#8B2DF5] text-white' : 'bg-[#0D081C] text-purple-200/50 border border-[#2C2050]'
                    }`}
                  >
                    {d.short}
                  </button>
                ))}
                <input type="time" value={newDailyStart} onChange={(e) => setNewDailyStart(e.target.value)} className="px-2 py-1 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white" />
                <span className="text-purple-200/50">→</span>
                <input type="time" value={newDailyEnd} onChange={(e) => setNewDailyEnd(e.target.value)} className="px-2 py-1 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white" />
                <select value={newTz} onChange={(e) => setNewTz(e.target.value)} className="px-2 py-1 rounded-lg bg-[#0D081C] border border-[#2C2050] text-white">
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1A1333] border border-[#2C2050] text-xs text-purple-100 cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setNewImageDataUrl(await compressImageToDataUrl(f, 1080, 0.78));
                    }}
                    className="hidden"
                  />
                  <ImagePlus className="w-4 h-4 text-[#A855F7]" />
                  {newImageDataUrl ? 'Photo prête' : 'Importer une photo'}
                </label>
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1A1333] border border-[#2C2050] text-xs text-purple-100 cursor-pointer">
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => setNewVideoFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                  <Video className="w-4 h-4 text-[#FFB800]" />
                  {newVideoFile ? newVideoFile.name : 'Importer une vidéo courte'}
                </label>
                <input
                  value={newVideoUrl}
                  onChange={(e) => setNewVideoUrl(e.target.value)}
                  placeholder="Ou lien vidéo MP4/WebM"
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
                />
                <button type="submit" disabled={creatingCamp} className="btn-sunset px-5 py-2 text-xs">
                  {creatingCamp ? 'Publication...' : 'Publier & programmer'}
                </button>
              </div>
            </form>
          )}

          {sortedCampaigns.length === 0 ? (
            <p className="text-xs text-purple-200/55 bg-[#130E24] border border-[#241B40] rounded-2xl p-6 text-center">
              Aucune campagne publicitaire soumise pour le moment.
            </p>
          ) : (
            sortedCampaigns.map((c, idx) => {
              const evalRes = evaluateCampaignSchedule(c);
              const stats = computeCampaignStats(c);
              return (
                <div
                  key={c.id}
                  className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-[#FFB800]/15 text-[#FFB800] font-mono text-[10px] font-bold">
                          Ordre #{idx + 1}
                        </span>
                        <h3 className="text-base font-bold text-white">{c.title}</h3>
                        <span className="text-xs text-[#FFB800] font-semibold">
                          {c.advertiserName} ({AD_FORMAT_LABELS[c.format]?.short})
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            c.paymentStatus === 'paid'
                              ? 'text-[#1DB954]'
                              : c.paymentStatus === 'pending_verification'
                                ? 'text-amber-300'
                                : 'text-rose-400'
                          }`}
                        >
                          · {c.paymentStatus === 'paid' ? 'Payé' : c.paymentStatus === 'pending_verification' ? 'Preuve à vérifier' : 'Non payé'}
                        </span>
                        <span className="text-[11px] text-purple-200/70">· {c.status}</span>
                      </div>
                      <p className="text-xs text-purple-200/60">
                        {c.startDate} {c.startTime} → {c.endDate} {c.endTime} ({c.timezone}) · Quotidien {c.dailyStartHour}-{c.dailyEndHour} · Skip {c.skipAfterSec ?? 5}s
                      </p>
                      <p className="text-xs text-purple-200/80 flex flex-wrap items-center gap-2 font-mono">
                        <BarChart3 className="w-3.5 h-3.5 text-[#A855F7]" />
                        <span>
                          {stats.impressions} impr. · {stats.views} vues ({stats.completedViews} compl., {stats.completionRate.toFixed(0)}%) · {stats.clicks} clics (CTR {stats.ctr.toFixed(1)}%) · Moy. {stats.avgWatchSec.toFixed(0)}s
                        </span>
                        <span className={evalRes.eligible ? 'text-[#1DB954] font-bold' : 'text-amber-300'}>
                          [{evalRes.eligible ? 'EN DIFFUSION' : evalRes.reason}]
                        </span>
                      </p>
                      {c.paymentSenderPhone && (
                        <p className="text-[11px] text-emerald-300">
                          Dépôt annoncé : {c.paymentSenderPhone} {c.paymentReference ? `· Réf : ${c.paymentReference}` : ''}
                        </p>
                      )}
                    </div>
                    {c.paymentProofPreview && (
                      <img
                        src={c.paymentProofPreview}
                        alt="Preuve"
                        className="w-24 h-16 object-cover rounded-lg border border-[#3B266D]"
                      />
                    )}
                  </div>

                  {/* Lifecycle & ordering buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#241B40]">
                    <button
                      onClick={() => handleMoveCampaign(idx, -1)}
                      disabled={idx === 0}
                      title="Avancer dans l'ordre"
                      className="p-1.5 rounded-full bg-[#1F1738] text-purple-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMoveCampaign(idx, 1)}
                      disabled={idx === sortedCampaigns.length - 1}
                      title="Reculer dans l'ordre"
                      className="p-1.5 rounded-full bg-[#1F1738] text-purple-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => previewSingleCampaign(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1F1738] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Aperçu
                    </button>
                    {c.paymentStatus !== 'paid' && (
                      <button
                        onClick={() =>
                          onUpdateCampaign(c.id, {
                            paymentStatus: 'paid',
                            status: c.status === 'pending_approval' || c.status === 'awaiting_payment' ? 'approved' : c.status,
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1DB954] text-black font-bold text-xs cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Valider paiement
                      </button>
                    )}
                    <button
                      onClick={() => onUpdateCampaign(c.id, { status: 'active' })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#8B2DF5] text-white font-bold text-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Activer
                    </button>
                    <button
                      onClick={() => openReschedule(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#241B40] text-purple-100 text-xs font-semibold cursor-pointer"
                    >
                      <CalendarClock className="w-3.5 h-3.5" /> Programmer
                    </button>
                    {c.status === 'paused' || c.status === 'suspended' ? (
                      <button
                        onClick={() => onUpdateCampaign(c.id, { status: 'active' })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1DB954]/20 text-[#1DB954] text-xs font-semibold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" /> Reprendre
                      </button>
                    ) : (
                      <button
                        onClick={() => onUpdateCampaign(c.id, { status: 'suspended' })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold cursor-pointer"
                      >
                        <Pause className="w-3.5 h-3.5" /> Suspendre
                      </button>
                    )}
                    <button
                      onClick={() =>
                        onUpdateCampaign(c.id, {
                          status: 'rejected',
                          rejectionReason: noteById[c.id] || 'Campagne non conforme aux règles Sonora.',
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/20 text-rose-300 text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Refuser
                    </button>
                    <button
                      onClick={() => onUpdateCampaign(c.id, { status: 'cancelled' })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-800 text-zinc-300 text-xs font-semibold cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" /> Arrêter
                    </button>
                    <button
                      onClick={() => onDeleteCampaign(c.id)}
                      className="ml-auto p-1.5 text-zinc-500 hover:text-rose-400 cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {rescheduleId === c.id && (
                    <div className="bg-[#0D081C] border border-[#3B266D] rounded-xl p-3 space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
                        <label className="space-y-1">
                          <span className="text-purple-200/55">Début</span>
                          <input type="date" value={rsStartDate} onChange={(e) => setRsStartDate(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                        </label>
                        <label className="space-y-1">
                          <span className="text-purple-200/55">Heure</span>
                          <input type="time" value={rsStartTime} onChange={(e) => setRsStartTime(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                        </label>
                        <label className="space-y-1">
                          <span className="text-purple-200/55">Fin</span>
                          <input type="date" value={rsEndDate} onChange={(e) => setRsEndDate(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                        </label>
                        <label className="space-y-1">
                          <span className="text-purple-200/55">Heure</span>
                          <input type="time" value={rsEndTime} onChange={(e) => setRsEndTime(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                        </label>
                        <label className="space-y-1">
                          <span className="text-purple-200/55">Skip (s)</span>
                          <input type="number" min={0} max={60} value={rsSkipSec} onChange={(e) => setRsSkipSec(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                        </label>
                        <label className="space-y-1">
                          <span className="text-purple-200/55">Photo (s)</span>
                          <input type="number" min={3} max={120} value={rsDisplaySec} onChange={(e) => setRsDisplaySec(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {DAY_LABELS.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() =>
                              setRsDays((prev) =>
                                prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                              )
                            }
                            className={`px-2 py-1 rounded-full font-bold cursor-pointer ${
                              rsDays.includes(d.id) ? 'bg-[#8B2DF5] text-white' : 'bg-[#130E24] text-purple-200/50 border border-[#2C2050]'
                            }`}
                          >
                            {d.short}
                          </button>
                        ))}
                        <input type="time" value={rsDailyStart} onChange={(e) => setRsDailyStart(e.target.value)} className="px-2 py-1 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                        <span className="text-purple-200/50">→</span>
                        <input type="time" value={rsDailyEnd} onChange={(e) => setRsDailyEnd(e.target.value)} className="px-2 py-1 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                        <select value={rsTz} onChange={(e) => setRsTz(e.target.value)} className="px-2 py-1 rounded-lg bg-[#130E24] border border-[#2C2050] text-white">
                          {COMMON_TIMEZONES.map((tz) => (
                            <option key={tz} value={tz}>{tz}</option>
                          ))}
                        </select>
                        <button onClick={() => handleSaveReschedule(c)} className="btn-sunset px-4 py-1.5 text-xs ml-auto">
                          Sauver la programmation
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Admin quote / partner exchange reply */}
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={noteById[c.id] || ''}
                      onChange={(e) => setNoteById((p) => ({ ...p, [c.id]: e.target.value }))}
                      placeholder="Répondre au partenaire / devis / motif..."
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[#0D081C] border border-[#2C2050] text-xs text-white"
                    />
                    <input
                      type="number"
                      min={0}
                      value={quoteAmtById[c.id] || ''}
                      onChange={(e) => setQuoteAmtById((p) => ({ ...p, [c.id]: e.target.value }))}
                      placeholder={`Devis (${currencySymbol})`}
                      className="w-32 px-3 py-1.5 rounded-lg bg-[#0D081C] border border-[#2C2050] text-xs text-white tabular-nums"
                    />
                    <button
                      onClick={() => handleSendAdminQuote(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#8B2DF5] text-white text-xs font-bold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Envoyer
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 2. AD CATALOG (NO CODE) */}
      {subTab === 'catalog' && (
        <div className="space-y-5">
          <form onSubmit={handleAddOffer} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Créer une offre dans le catalogue publicitaire</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={offerName}
                onChange={(e) => setOfferName(e.target.value)}
                placeholder="Nom de l’offre pub *"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
              />
              <select
                value={offerFormat}
                onChange={(e) => setOfferFormat(e.target.value as AdFormat)}
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
              >
                {(Object.keys(AD_FORMAT_LABELS) as AdFormat[]).map((f) => (
                  <option key={f} value={f}>
                    {AD_FORMAT_LABELS[f].label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                placeholder={`Prix base (${currencySymbol})`}
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white tabular-nums"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="number"
                min={1}
                value={offerDays}
                onChange={(e) => setOfferDays(e.target.value)}
                placeholder="Durée (jours)"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={offerCpm}
                onChange={(e) => setOfferCpm(e.target.value)}
                placeholder="CPM"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={offerCpc}
                onChange={(e) => setOfferCpc(e.target.value)}
                placeholder="CPC"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white tabular-nums"
              />
            </div>
            <textarea
              rows={2}
              value={offerDesc}
              onChange={(e) => setOfferDesc(e.target.value)}
              placeholder="Description de l’emplacement et des résultats mesurables..."
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white resize-none"
            />
            <button type="submit" className="btn-sunset px-5 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Ajouter au catalogue pub
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map((o) => (
              <div key={o.id} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#FFB800]">
                      {AD_FORMAT_LABELS[o.format]?.label} · {o.durationDays}j
                    </p>
                    <h4 className="text-sm font-bold text-white">{o.name}</h4>
                  </div>
                  <button
                    onClick={() => onDeleteOffer(o.id)}
                    className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-purple-200/65">{o.description}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#241B40] text-xs">
                  <span className="font-mono font-bold text-white">
                    {formatMoney(o.basePrice, currencySymbol)}
                  </span>
                  <button
                    onClick={() => onSaveOffer({ ...o, isActive: !o.isActive })}
                    className={`font-semibold cursor-pointer ${
                      o.isActive ? 'text-[#1DB954]' : 'text-zinc-500'
                    }`}
                  >
                    {o.isActive ? 'Visible' : 'Masquée'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. ADVERTISERS */}
      {subTab === 'advertisers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {advertisers.length === 0 ? (
            <p className="text-xs text-purple-200/55 bg-[#130E24] border border-[#241B40] rounded-2xl p-6">
              Aucun compte annonceur enregistré pour le moment.
            </p>
          ) : (
            advertisers.map((adv) => (
              <div key={adv.uid} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#A855F7]" />
                    {adv.companyName}
                  </h4>
                  <button
                    onClick={() => onToggleVerifyAdvertiser(adv, !adv.isVerified)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      adv.isVerified
                        ? 'bg-[#1DB954]/20 text-[#1DB954]'
                        : 'bg-[#241B40] text-purple-200/70'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {adv.isVerified ? 'Vérifié' : 'Vérifier'}
                  </button>
                </div>
                <p className="text-xs text-purple-200/65">
                  {adv.contactName} · {adv.email} {adv.phone ? `· ${adv.phone}` : ''}
                </p>
                {adv.sector && <p className="text-[11px] text-purple-200/50">Secteur : {adv.sector}</p>}
              </div>
            ))
          )}
        </div>
      )}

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
