import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  ImagePlus,
  Megaphone,
  MessageSquare,
  Pause,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Video,
  XCircle,
} from 'lucide-react';
import {
  AdCampaign,
  AdCampaignStatus,
  AdCatalogOffer,
  AdFormat,
  AdvertiserProfile,
  PaymentNetwork,
} from '../types';
import {
  AD_FORMAT_LABELS,
  COMMON_TIMEZONES,
  computeCampaignStats,
  DAY_LABELS,
  evaluateCampaignSchedule,
} from '../utils/adScheduler';
import {
  compressImageToDataUrl,
  formatMoney,
  saveLocalVideoBlob,
} from '../utils/mediaStorage';

interface AdvertiserPortalViewProps {
  isAuthenticated: boolean;
  userEmail: string;
  userName: string;
  userUid: string;
  currencySymbol: string;
  advertiserProfile: AdvertiserProfile | null;
  adCatalogOffers: AdCatalogOffer[];
  myCampaigns: AdCampaign[];
  paymentNetworks: PaymentNetwork[];
  onRequireAuth: () => void;
  onSaveProfile: (profile: Omit<AdvertiserProfile, 'uid' | 'isVerified' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onCreateCampaign: (payload: Omit<AdCampaign, 'id' | 'advertiserUid' | 'spentAmount' | 'metrics' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateCampaign: (campaignId: string, patch: Partial<AdCampaign>) => Promise<void>;
  onOpenMessages: () => void;
}

const STATUS_META: Record<AdCampaignStatus, { label: string; color: string }> = {
  quote_requested: { label: 'Devis demandé', color: 'text-amber-300' },
  negotiating: { label: 'En négociation', color: 'text-sky-300' },
  awaiting_payment: { label: 'En attente de paiement', color: 'text-[#FFB800]' },
  pending_approval: { label: 'Validation admin requise', color: 'text-amber-300' },
  approved: { label: 'Approuvée', color: 'text-[#1DB954]' },
  scheduled: { label: 'Programmée', color: 'text-purple-300' },
  active: { label: 'En diffusion', color: 'text-[#1DB954]' },
  paused: { label: 'En pause', color: 'text-purple-200/70' },
  suspended: { label: 'Suspendue', color: 'text-rose-400' },
  rejected: { label: 'Refusée', color: 'text-rose-400' },
  cancelled: { label: 'Annulée', color: 'text-zinc-400' },
  completed: { label: 'Terminée', color: 'text-zinc-300' },
};

export const AdvertiserPortalView: React.FC<AdvertiserPortalViewProps> = ({
  isAuthenticated,
  userEmail,
  userName,
  currencySymbol,
  advertiserProfile,
  adCatalogOffers,
  myCampaigns,
  paymentNetworks,
  onRequireAuth,
  onSaveProfile,
  onCreateCampaign,
  onUpdateCampaign,
  onOpenMessages,
}) => {
  const [tab, setTab] = useState<'catalog' | 'campaigns' | 'stats' | 'profile'>('catalog');
  const [selectedOffer, setSelectedOffer] = useState<AdCatalogOffer | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Profile draft
  const [companyName, setCompanyName] = useState(advertiserProfile?.companyName || '');
  const [contactName, setContactName] = useState(advertiserProfile?.contactName || userName);
  const [phone, setPhone] = useState(advertiserProfile?.phone || '');
  const [sector, setSector] = useState(advertiserProfile?.sector || 'Musique & Culture');
  const [website, setWebsite] = useState(advertiserProfile?.website || '');
  const [description, setDescription] = useState(advertiserProfile?.description || '');
  const [logoDataUrl, setLogoDataUrl] = useState(advertiserProfile?.logoDataUrl || '');

  // Campaign builder draft
  const [campTitle, setCampTitle] = useState('');
  const [campDesc, setCampDesc] = useState('');
  const [campFormat, setCampFormat] = useState<AdFormat>('home_sponsored');
  const [campCta, setCampCta] = useState('Découvrir');
  const [campUrl, setCampUrl] = useState('');
  const [campBudget, setCampBudget] = useState('40000');
  const [campImpLimit, setCampImpLimit] = useState('');
  const [campMode, setCampMode] = useState<'quote_requested' | 'pending_approval'>('quote_requested');
  const [campMediaDataUrl, setCampMediaDataUrl] = useState('');
  const [campVideoFile, setCampVideoFile] = useState<File | null>(null);
  const [campVideoUrl, setCampVideoUrl] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(today);
  const [startTime, setStartTime] = useState('08:00');
  const [endDate, setEndDate] = useState(nextWeek);
  const [endTime, setEndTime] = useState('22:00');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5, 6, 0]);
  const [dailyStartHour, setDailyStartHour] = useState('08:00');
  const [dailyEndHour, setDailyEndHour] = useState('22:00');
  const [timezone, setTimezone] = useState('Africa/Abidjan');
  const [submittingCamp, setSubmittingCamp] = useState(false);

  // Negotiation / Payment proof
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [replyAmount, setReplyAmount] = useState<Record<string, string>>({});
  const [payCampId, setPayCampId] = useState<string | null>(null);
  const [payPhone, setPayPhone] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payProof, setPayProof] = useState('');

  const activeOffers = useMemo(
    () =>
      [...adCatalogOffers]
        .filter((o) => o.isActive)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
    [adCatalogOffers]
  );

  const totals = useMemo(() => {
    return myCampaigns.reduce(
      (acc, c) => {
        const s = computeCampaignStats(c);
        acc.impressions += s.impressions;
        acc.views += s.views;
        acc.completedViews += s.completedViews;
        acc.watchDurationSec += s.watchDurationSec;
        acc.clicks += s.clicks;
        acc.conversions += s.conversions;
        acc.spentAmount += s.spentAmount;
        acc.remainingBudget += s.remainingBudget;
        return acc;
      },
      {
        impressions: 0,
        views: 0,
        completedViews: 0,
        watchDurationSec: 0,
        clicks: 0,
        conversions: 0,
        spentAmount: 0,
        remainingBudget: 0,
      }
    );
  }, [myCampaigns]);

  const totalCtr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#8B2DF5]/20 border border-[#8B2DF5]/40 flex items-center justify-center mx-auto">
          <Briefcase className="w-8 h-8 text-[#FFB800]" />
        </div>
        <h1 className="text-3xl font-display font-extrabold text-white">
          Portail Annonceurs & Sponsors Sonora
        </h1>
        <p className="text-sm text-purple-100/75 leading-relaxed">
          Créez votre compte entreprise pour consulter le catalogue publicitaire, demander un devis, déposer vos vidéos et visuels, programmer vos campagnes heure par heure et suivre des statistiques réelles.
        </p>
        <button onClick={onRequireAuth} className="btn-sunset px-7 py-3 text-sm">
          Se connecter / Créer un compte annonceur
        </button>
      </div>
    );
  }

  const handlePickLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setLogoDataUrl(await compressImageToDataUrl(f, 400, 0.8));
  };

  const handlePickCampMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCampMediaDataUrl(await compressImageToDataUrl(f, 900, 0.72));
  };

  const handlePickPayProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPayProof(await compressImageToDataUrl(f, 900, 0.72));
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim()) return;
    setSavingProfile(true);
    try {
      await onSaveProfile({
        companyName: companyName.trim().slice(0, 120),
        contactName: contactName.trim().slice(0, 120),
        email: userEmail,
        phone: phone.trim().slice(0, 60),
        sector: sector.trim().slice(0, 80),
        website: website.trim().slice(0, 300),
        description: description.trim().slice(0, 800),
        ...(logoDataUrl ? { logoDataUrl } : {}),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const startFromOffer = (offer: AdCatalogOffer) => {
    setSelectedOffer(offer);
    setCampFormat(offer.format);
    setCampBudget(String(offer.basePrice));
    const end = new Date(Date.now() + offer.durationDays * 86400000).toISOString().slice(0, 10);
    setEndDate(end);
    setTab('campaigns');
  };

  const toggleDay = (d: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const handleCreateCamp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campTitle.trim()) return;
    setSubmittingCamp(true);
    try {
      let videoLocalKey: string | undefined;
      if (campVideoFile) {
        videoLocalKey = `advid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        await saveLocalVideoBlob(videoLocalKey, campVideoFile);
      }
      const budgetNum = Math.max(0, Number(campBudget) || 0);
      await onCreateCampaign({
        advertiserName: advertiserProfile?.companyName || companyName.trim() || userName,
        advertiserEmail: userEmail,
        ...(selectedOffer ? { offerId: selectedOffer.id } : {}),
        title: campTitle.trim().slice(0, 120),
        description: campDesc.trim().slice(0, 600),
        format: campFormat,
        ctaLabel: campCta.trim().slice(0, 60) || 'Découvrir',
        targetUrl: campUrl.trim().slice(0, 500),
        mediaType: campVideoFile || campVideoUrl ? 'video' : campFormat === 'sponsored_artist' ? 'artist' : campFormat === 'sponsored_album' ? 'album' : 'image',
        ...(campMediaDataUrl ? { mediaDataUrl: campMediaDataUrl } : {}),
        ...(videoLocalKey ? { videoLocalKey } : {}),
        ...(campVideoUrl.trim() ? { videoUrl: campVideoUrl.trim().slice(0, 500) } : {}),
        status: campMode,
        paymentStatus: 'unpaid',
        budget: budgetNum,
        quoteAmount: budgetNum,
        cpmRate: selectedOffer?.cpmRate ?? 900,
        cpcRate: selectedOffer?.cpcRate ?? 50,
        ...(campImpLimit && Number(campImpLimit) > 0
          ? { impressionsLimit: Math.round(Number(campImpLimit)) }
          : {}),
        startDate,
        startTime,
        endDate,
        endTime,
        daysOfWeek: daysOfWeek.length > 0 ? daysOfWeek : [0, 1, 2, 3, 4, 5, 6],
        dailyStartHour,
        dailyEndHour,
        timezone,
        quoteHistory: [
          {
            senderRole: 'advertiser',
            senderName: advertiserProfile?.companyName || userName,
            text: campMode === 'quote_requested'
              ? `Demande de devis envoyée (${formatMoney(budgetNum, currencySymbol)})`
              : `Campagne soumise pour validation (${formatMoney(budgetNum, currencySymbol)})`,
            proposedAmount: budgetNum,
            at: new Date().toISOString(),
          },
        ],
      });
      setCampTitle('');
      setCampDesc('');
      setCampUrl('');
      setCampMediaDataUrl('');
      setCampVideoFile(null);
      setCampVideoUrl('');
      setSelectedOffer(null);
    } finally {
      setSubmittingCamp(false);
    }
  };

  const handleSendQuoteReply = async (c: AdCampaign) => {
    const text = (replyText[c.id] || '').trim();
    if (!text) return;
    const amt = replyAmount[c.id] ? Number(replyAmount[c.id]) : undefined;
    const nextHistory = [
      ...(c.quoteHistory || []),
      {
        senderRole: 'advertiser' as const,
        senderName: advertiserProfile?.companyName || userName,
        text,
        ...(amt && amt > 0 ? { proposedAmount: amt } : {}),
        at: new Date().toISOString(),
      },
    ].slice(-50);
    await onUpdateCampaign(c.id, {
      quoteHistory: nextHistory,
      status: 'negotiating',
    });
    setReplyText((p) => ({ ...p, [c.id]: '' }));
    setReplyAmount((p) => ({ ...p, [c.id]: '' }));
  };

  const handleSubmitPaymentProof = async (c: AdCampaign) => {
    if (!payPhone.trim()) return;
    await onUpdateCampaign(c.id, {
      paymentStatus: 'pending_verification',
      paymentSenderPhone: payPhone.trim().slice(0, 80),
      paymentReference: payRef.trim().slice(0, 80),
      ...(payProof ? { paymentProofPreview: payProof } : {}),
      status: 'pending_approval',
    });
    setPayCampId(null);
    setPayPhone('');
    setPayRef('');
    setPayProof('');
  };

  return (
    <div className="space-y-6 pb-14 max-w-6xl mx-auto">
      {/* Header */}
      <section className="rounded-3xl bg-gradient-to-br from-[#2B1055] via-[#170E2E] to-[#0E091A] border border-[#3B266D] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FFB800]">
            <Briefcase className="w-4 h-4" />
            <span>Portail Annonceurs, Marques & Sponsors</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold text-white">
            {advertiserProfile?.companyName || 'Développez votre marque sur Sonora'}
          </h1>
          <p className="text-xs text-purple-100/75 leading-relaxed">
            Aucune publicité n’interrompt une chanson en cours ni un téléchargement actif. Toutes les campagnes non payées ou non approuvées sont strictement bloquées.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={onOpenMessages} className="btn-studio px-4 py-2.5 text-xs inline-flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#1DB954]" />
            Écrire à l’administration
          </button>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'catalog', label: 'Catalogue publicitaire', icon: Megaphone },
            { id: 'campaigns', label: `Mes campagnes (${myCampaigns.length})`, icon: Calendar },
            { id: 'stats', label: 'Statistiques réelles', icon: BarChart3 },
            { id: 'profile', label: 'Entreprise', icon: Building2 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-[#8B2DF5] text-white'
                  : 'bg-[#17112B] text-purple-100/75 hover:bg-[#241B40]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. CATALOG */}
      {tab === 'catalog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeOffers.map((offer) => {
            const meta = AD_FORMAT_LABELS[offer.format];
            return (
              <div
                key={offer.id}
                className="bg-[#130E24] border border-[#241B40] hover:border-[#8B2DF5]/60 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#FFB800]">{meta.short}</span>
                    <span className="text-[11px] text-purple-200/55">{offer.durationDays} jours</span>
                  </div>
                  <h3 className="text-base font-display font-extrabold text-white">{offer.name}</h3>
                  <p className="text-xs text-purple-100/70 leading-relaxed">{offer.description}</p>
                  <p className="text-[11px] text-purple-200/55">
                    Emplacement : <span className="text-purple-100">{meta.placement}</span>
                  </p>
                </div>
                <div className="space-y-3 pt-3 border-t border-[#241B40]">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xl font-mono font-extrabold text-white tabular-nums">
                      {formatMoney(offer.basePrice, currencySymbol)}
                    </span>
                    <span className="text-[11px] text-purple-200/50">
                      CPM {offer.cpmRate ?? 0} · CPC {offer.cpcRate ?? 0}
                    </span>
                  </div>
                  <button
                    onClick={() => startFromOffer(offer)}
                    className="w-full btn-sunset py-2.5 text-xs"
                  >
                    Demander un devis / Créer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. CAMPAIGNS & BUILDER */}
      {tab === 'campaigns' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCamp}
            className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#FFB800]" />
                {selectedOffer
                  ? `Nouvelle campagne — ${selectedOffer.name}`
                  : 'Nouvelle demande de campagne / devis'}
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCampMode('quote_requested')}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    campMode === 'quote_requested'
                      ? 'bg-[#8B2DF5] text-white'
                      : 'bg-[#0D081C] text-purple-200/60 border border-[#2C2050]'
                  }`}
                >
                  Demande de devis
                </button>
                <button
                  type="button"
                  onClick={() => setCampMode('pending_approval')}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    campMode === 'pending_approval'
                      ? 'bg-[#8B2DF5] text-white'
                      : 'bg-[#0D081C] text-purple-200/60 border border-[#2C2050]'
                  }`}
                >
                  Soumettre directement
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                required
                value={campTitle}
                onChange={(e) => setCampTitle(e.target.value)}
                placeholder="Titre de la campagne *"
                className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
              />
              <select
                value={campFormat}
                onChange={(e) => setCampFormat(e.target.value as AdFormat)}
                className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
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
                value={campBudget}
                onChange={(e) => setCampBudget(e.target.value)}
                placeholder={`Budget (${currencySymbol})`}
                className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white tabular-nums"
              />
            </div>

            <textarea
              rows={2}
              value={campDesc}
              onChange={(e) => setCampDesc(e.target.value)}
              placeholder="Message publicitaire et objectif..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white resize-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={campCta}
                onChange={(e) => setCampCta(e.target.value)}
                placeholder="Bouton d’action (ex: Découvrir)"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
              />
              <input
                value={campUrl}
                onChange={(e) => setCampUrl(e.target.value)}
                placeholder="Lien de destination (https://...)"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
              />
              <input
                type="number"
                min={0}
                value={campImpLimit}
                onChange={(e) => setCampImpLimit(e.target.value)}
                placeholder="Limite d’impressions (optionnel)"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white tabular-nums"
              />
            </div>

            {/* Schedule grid */}
            <div className="bg-[#0D081C] border border-[#241B40] rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#A855F7]" />
                Programmation horaire (exécutée automatiquement même hors ligne admin)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-purple-200/55">Date début</span>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Heure début</span>
                  <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Date fin</span>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Heure fin</span>
                  <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-purple-200/55 mr-1">Jours :</span>
                {DAY_LABELS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDay(d.id)}
                    className={`px-2.5 py-1 rounded-full font-bold cursor-pointer ${
                      daysOfWeek.includes(d.id)
                        ? 'bg-[#8B2DF5] text-white'
                        : 'bg-[#130E24] text-purple-200/50 border border-[#2C2050]'
                    }`}
                  >
                    {d.short}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-purple-200/55">Plage quotidienne début</span>
                  <input type="time" value={dailyStartHour} onChange={(e) => setDailyStartHour(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Plage quotidienne fin</span>
                  <input type="time" value={dailyEndHour} onChange={(e) => setDailyEndHour(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-purple-200/55">Fuseau horaire</span>
                  <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-white">
                    {COMMON_TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Creative upload */}
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1A1333] border border-[#2C2050] text-xs font-semibold text-purple-100 cursor-pointer hover:border-[#8B2DF5]">
                <input type="file" accept="image/*" onChange={handlePickCampMedia} className="hidden" />
                <ImagePlus className="w-4 h-4 text-[#A855F7]" />
                {campMediaDataUrl ? 'Visuel importé' : 'Importer visuel'}
              </label>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1A1333] border border-[#2C2050] text-xs font-semibold text-purple-100 cursor-pointer hover:border-[#8B2DF5]">
                <input type="file" accept="video/*" onChange={(e) => setCampVideoFile(e.target.files?.[0] || null)} className="hidden" />
                <Video className="w-4 h-4 text-[#FFB800]" />
                {campVideoFile ? campVideoFile.name : 'Importer vidéo'}
              </label>
              <input
                value={campVideoUrl}
                onChange={(e) => setCampVideoUrl(e.target.value)}
                placeholder="Ou lien vidéo MP4/WebM"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white"
              />
              <button type="submit" disabled={submittingCamp} className="btn-sunset px-6 py-2.5 text-xs">
                {submittingCamp ? 'Envoi...' : 'Envoyer la campagne'}
              </button>
            </div>
          </form>

          {/* List */}
          <div className="space-y-4">
            {myCampaigns.length === 0 ? (
              <p className="text-xs text-purple-200/55 text-center py-6">
                Aucune campagne créée pour le moment.
              </p>
            ) : (
              myCampaigns.map((c) => {
                const st = STATUS_META[c.status] || STATUS_META.pending_approval;
                const evalRes = evaluateCampaignSchedule(c);
                const stats = computeCampaignStats(c);
                return (
                  <div key={c.id} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-white">{c.title}</h3>
                          <span className={`text-xs font-bold ${st.color}`}>· {st.label}</span>
                          <span className="text-[11px] font-semibold text-purple-200/60">
                            · Paiement :{' '}
                            {c.paymentStatus === 'paid'
                              ? 'Payé'
                              : c.paymentStatus === 'pending_verification'
                                ? 'Preuve soumise'
                                : 'Non payé'}
                          </span>
                        </div>
                        <p className="text-xs text-purple-200/60">
                          {AD_FORMAT_LABELS[c.format]?.label} · {c.startDate} {c.startTime} → {c.endDate} {c.endTime} ({c.timezone})
                        </p>
                        <p className="text-[11px] text-purple-200/55">
                          Budget : {formatMoney(c.budget, currencySymbol)} · Dépensé : {formatMoney(stats.spentAmount, currencySymbol)} · État moteur :{' '}
                          <span className={evalRes.eligible ? 'text-[#1DB954] font-semibold' : 'text-amber-300'}>
                            {evalRes.eligible ? 'Éligible à la diffusion' : `Bloquée (${evalRes.reason})`}
                          </span>
                        </p>
                        {c.rejectionReason && (
                          <p className="text-xs text-rose-400">Motif du refus : {c.rejectionReason}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {c.paymentStatus === 'unpaid' && c.status !== 'cancelled' && c.status !== 'rejected' && (
                          <button
                            onClick={() => setPayCampId(payCampId === c.id ? null : c.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFB800] text-[#090612] font-bold text-xs cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" /> Déposer preuve paiement
                          </button>
                        )}
                        {(c.status === 'active' || c.status === 'scheduled' || c.status === 'approved') && (
                          <button
                            onClick={() => onUpdateCampaign(c.id, { status: 'paused' })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#241B40] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </button>
                        )}
                        {c.status !== 'cancelled' && c.status !== 'completed' && (
                          <button
                            onClick={() => onUpdateCampaign(c.id, { status: 'cancelled' })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/15 text-rose-300 text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Annuler
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Payment proof drawer */}
                    {payCampId === c.id && (
                      <div className="rounded-xl bg-[#0D081C] border border-[#FFB800]/35 p-4 space-y-3">
                        <p className="text-xs font-bold text-[#FFB800]">
                          Règlement de campagne ({formatMoney(c.quoteAmount ?? c.budget, currencySymbol)})
                        </p>
                        {paymentNetworks.filter((n) => n.isActive).length > 0 && (
                          <div className="flex flex-wrap gap-2 text-[11px] text-purple-100/80">
                            {paymentNetworks.filter((n) => n.isActive).slice(0, 3).map((n) => (
                              <span key={n.id} className="px-2.5 py-1 rounded-lg bg-[#130E24] border border-[#2C2050]">
                                {n.name} : <strong className="font-mono">{n.accountNumber}</strong>
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            value={payPhone}
                            onChange={(e) => setPayPhone(e.target.value)}
                            placeholder="Numéro ayant fait le dépôt *"
                            className="px-3 py-2 rounded-lg bg-[#130E24] border border-[#2C2050] text-xs text-white"
                          />
                          <input
                            value={payRef}
                            onChange={(e) => setPayRef(e.target.value)}
                            placeholder="Référence transaction"
                            className="px-3 py-2 rounded-lg bg-[#130E24] border border-[#2C2050] text-xs text-white"
                          />
                          <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1333] border border-[#2C2050] text-xs text-purple-100 cursor-pointer">
                            <input type="file" accept="image/*" onChange={handlePickPayProof} className="hidden" />
                            <ImagePlus className="w-3.5 h-3.5 text-[#1DB954]" />
                            {payProof ? 'Capture prête' : 'Capture dépôt'}
                          </label>
                        </div>
                        <button
                          onClick={() => handleSubmitPaymentProof(c)}
                          className="btn-sunset px-5 py-2 text-xs"
                        >
                          Soumettre la preuve pour validation
                        </button>
                      </div>
                    )}

                    {/* Quote negotiation history */}
                    <div className="rounded-xl bg-[#0D081C] border border-[#241B40] p-3 space-y-2">
                      <p className="text-[11px] font-bold text-purple-200/75 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-[#A855F7]" />
                        Négociation & Devis avec l’administration
                      </p>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {(c.quoteHistory || []).map((q, idx) => (
                          <div
                            key={idx}
                            className={`text-xs px-3 py-1.5 rounded-lg ${
                              q.senderRole === 'admin'
                                ? 'bg-[#1DB954]/10 text-emerald-100'
                                : 'bg-[#8B2DF5]/15 text-purple-100'
                            }`}
                          >
                            <strong>{q.senderName}</strong>
                            {q.proposedAmount ? ` · ${formatMoney(q.proposedAmount, currencySymbol)}` : ''} : {q.text}
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          value={replyText[c.id] || ''}
                          onChange={(e) => setReplyText((p) => ({ ...p, [c.id]: e.target.value }))}
                          placeholder="Votre message de négociation..."
                          className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-xs text-white"
                        />
                        <input
                          type="number"
                          min={0}
                          value={replyAmount[c.id] || ''}
                          onChange={(e) => setReplyAmount((p) => ({ ...p, [c.id]: e.target.value }))}
                          placeholder="Montant proposé"
                          className="w-32 px-3 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-xs text-white tabular-nums"
                        />
                        <button
                          onClick={() => handleSendQuoteReply(c)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#8B2DF5] text-white text-xs font-bold cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" /> Envoyer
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

      {/* 3. REAL STATISTICS */}
      {tab === 'stats' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 flex items-start gap-2.5 text-xs text-purple-100/80">
            <ShieldCheck className="w-4 h-4 text-[#1DB954] shrink-0 mt-0.5" />
            <span>
              Toutes les statistiques ci-dessous sont issues exclusivement d’événements réels enregistrés dans la base Sonora. Aucune statistique n’est inventée ; les clics sont distincts des conversions/installations mesurées.
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Impressions', val: totals.impressions.toLocaleString('fr-FR') },
              { label: 'Vues', val: totals.views.toLocaleString('fr-FR') },
              { label: 'Vues complètes', val: totals.completedViews.toLocaleString('fr-FR') },
              { label: 'Durée visionnage', val: `${totals.watchDurationSec}s` },
              { label: 'Clics', val: totals.clicks.toLocaleString('fr-FR') },
              { label: 'CTR réel', val: `${totalCtr.toFixed(2)}%` },
              { label: 'Dépenses', val: formatMoney(totals.spentAmount, currencySymbol) },
              { label: 'Budget restant', val: formatMoney(totals.remainingBudget, currencySymbol) },
            ].map((k) => (
              <div key={k.label} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
                <p className="text-[11px] text-purple-200/55">{k.label}</p>
                <p className="text-xl font-mono font-extrabold text-white tabular-nums mt-1">{k.val}</p>
              </div>
            ))}
          </div>
          <div className="bg-[#130E24] border border-[#241B40] rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-[#0D081C] text-purple-200/55 border-b border-[#241B40]">
                <tr>
                  <th className="px-4 py-3">Campagne</th>
                  <th className="px-4 py-3">Impr.</th>
                  <th className="px-4 py-3">Vues / Compl.</th>
                  <th className="px-4 py-3">Clics (CTR)</th>
                  <th className="px-4 py-3">Conversions</th>
                  <th className="px-4 py-3">Budget restant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#241B40]">
                {myCampaigns.map((c) => {
                  const s = computeCampaignStats(c);
                  return (
                    <tr key={c.id} className="text-purple-100">
                      <td className="px-4 py-3 font-semibold text-white">{c.title}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{s.impressions}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {s.views} / {s.completedViews} ({s.watchDurationSec}s)
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {s.clicks} ({s.ctr.toFixed(1)}%)
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">{s.conversions}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#FFB800]">
                        {formatMoney(s.remainingBudget, currencySymbol)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. COMPANY PROFILE */}
      {tab === 'profile' && (
        <form onSubmit={handleProfileSubmit} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-6 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#A855F7]" />
              Fiche entreprise annonceur
            </h2>
            {advertiserProfile?.isVerified ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1DB954]">
                <CheckCircle2 className="w-4 h-4" /> Compte vérifié
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-purple-200/55">
                <Clock className="w-4 h-4" /> En attente de vérification
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Nom de l’entreprise / marque *"
              className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
            />
            <input
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Nom du responsable *"
              className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Téléphone"
              className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
            />
            <input
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              placeholder="Secteur d’activité"
              className="px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
            />
          </div>
          <input
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="Site web (https://...)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
          />
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Présentez votre entreprise, vos produits et votre audience cible..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white resize-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1A1333] border border-[#2C2050] text-xs text-purple-100 cursor-pointer">
              <input type="file" accept="image/*" onChange={handlePickLogo} className="hidden" />
              <ImagePlus className="w-4 h-4 text-[#A855F7]" />
              {logoDataUrl ? 'Changer le logo' : 'Importer le logo'}
            </label>
            {logoDataUrl && (
              <img src={logoDataUrl} alt="Logo" className="w-10 h-10 rounded-lg object-cover border border-[#2C2050]" />
            )}
            <button type="submit" disabled={savingProfile} className="btn-sunset px-6 py-2.5 text-xs ml-auto inline-flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5" />
              {savingProfile ? 'Enregistrement...' : 'Enregistrer mon profil'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
