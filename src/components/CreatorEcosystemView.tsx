import React, { useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Flame,
  Globe,
  Heart,
  Image as ImageIcon,
  MapPin,
  Megaphone,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Trophy,
  Upload,
  Vote,
  X,
} from 'lucide-react';
import {
  CHART_SCOPE_LABELS,
  SOCIAL_CHART_CATEGORY_LABELS,
} from '../data/creatorEcosystemPresets';
import {
  AdCampaign,
  AwardCeremony,
  AwardNominee,
  AwardVote,
  AwardVotePayment,
  ChartScopeLevel,
  CreatorCertification,
  CreatorTrophyAward,
  EditorialFeature,
  NewTalentPick,
  PaymentConfig,
  PaymentNetwork,
  SocialChart,
  SocialChartCategory,
  SubscriptionPlan,
  TrophyTemplate,
} from '../types';
import { isSafeExternalUrl } from '../utils/adScheduler';
import { formatMoney } from '../utils/mediaStorage';

type EcosystemTab =
  | 'plans'
  | 'editorial'
  | 'charts'
  | 'awards'
  | 'showcase'
  | 'talents';

interface CreatorEcosystemViewProps {
  plans: SubscriptionPlan[];
  paymentConfig: PaymentConfig;
  networks?: PaymentNetwork[];
  editorialFeatures: EditorialFeature[];
  sponsoredCampaigns: AdCampaign[];
  socialCharts: SocialChart[];
  creatorCertifications: CreatorCertification[];
  creatorTrophies: CreatorTrophyAward[];
  awardCeremonies: AwardCeremony[];
  awardNominees: AwardNominee[];
  myAwardVotes: AwardVote[];
  myVotePayments?: AwardVotePayment[];
  newTalentPicks: NewTalentPick[];
  isAuthenticated: boolean;
  onSelectPlan: (plan: SubscriptionPlan) => void;
  onCastAwardVote: (nominee: AwardNominee) => Promise<void>;
  onSubmitVotePayment?: (payload: {
    ceremony: AwardCeremony;
    nominee: AwardNominee;
    votesCount: number;
    network: PaymentNetwork;
    senderPhone: string;
    referenceCode: string;
    declaredAmount: number;
    screenshotPreview?: string;
  }) => Promise<void>;
  onRequireAuth: () => void;
}

const renderTrophyIcon = (style: TrophyTemplate['iconStyle'], className = 'w-5 h-5') => {
  switch (style) {
    case 'crown':
      return <Crown className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'trophy':
    default:
      return <Trophy className={className} />;
  }
};

const KIND_LABELS: Record<EditorialFeature['kind'], string> = {
  editorial: 'Sélection éditoriale',
  featured_creator: 'Créateur à la une',
  thematic_collection: 'Collection thématique',
  discovery_week: 'Semaine de découverte',
  new_talent: 'Nouveau talent',
};

function compressProofImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image invalide.'));
      img.onload = () => {
        const scale = Math.min(1, 720 / Math.max(img.width, img.height, 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) {
          reject(new Error('Compression impossible.'));
          return;
        }
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let q = 0.72;
        let out = c.toDataURL('image/jpeg', q);
        while (out.length > 185000 && q > 0.35) {
          q -= 0.1;
          out = c.toDataURL('image/jpeg', q);
        }
        resolve(out);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const CreatorEcosystemView: React.FC<CreatorEcosystemViewProps> = ({
  plans,
  paymentConfig,
  networks = [],
  editorialFeatures,
  sponsoredCampaigns,
  socialCharts,
  creatorCertifications,
  creatorTrophies,
  awardCeremonies,
  awardNominees,
  myAwardVotes,
  myVotePayments = [],
  newTalentPicks,
  isAuthenticated,
  onSelectPlan,
  onCastAwardVote,
  onSubmitVotePayment,
  onRequireAuth,
}) => {
  const [tab, setTab] = useState<EcosystemTab>('awards');
  const [chartCatFilter, setChartCatFilter] = useState<'all' | SocialChartCategory>('all');
  const [chartScopeFilter, setChartScopeFilter] = useState<'all' | ChartScopeLevel>('all');
  const [selectedCeremonyId, setSelectedCeremonyId] = useState<string>('');
  const [votingNomineeId, setVotingNomineeId] = useState<string | null>(null);

  // Paid vote modal state
  const [paidVoteNominee, setPaidVoteNominee] = useState<AwardNominee | null>(null);
  const [voteQty, setVoteQty] = useState(1);
  const [selectedNetId, setSelectedNetId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [refCode, setRefCode] = useState('');
  const [declaredAmt, setDeclaredAmt] = useState('');
  const [proofPreview, setProofPreview] = useState('');
  const [voteErr, setVoteErr] = useState('');
  const [submittingPaid, setSubmittingPaid] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Trophy poster modal
  const [previewAward, setPreviewAward] = useState<CreatorTrophyAward | null>(null);

  const creatorPlans = useMemo(
    () =>
      plans
        .filter((p) => p.isActive && (p.targetAudience === 'artiste' || p.category === 'artiste' || Boolean(p.tierCode)))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
    [plans]
  );

  const publishedCharts = useMemo(
    () =>
      socialCharts.filter(
        (c) =>
          c.status === 'published' &&
          (chartCatFilter === 'all' || c.category === chartCatFilter) &&
          (chartScopeFilter === 'all' || c.scopeLevel === chartScopeFilter)
      ),
    [socialCharts, chartCatFilter, chartScopeFilter]
  );

  const activeEditorial = useMemo(
    () => editorialFeatures.filter((e) => e.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [editorialFeatures]
  );

  const activeSponsored = useMemo(
    () =>
      sponsoredCampaigns.filter(
        (c) => c.paymentStatus === 'paid' && ['approved', 'scheduled', 'active'].includes(c.status)
      ),
    [sponsoredCampaigns]
  );

  const activeCertifications = useMemo(
    () => creatorCertifications.filter((c) => c.status === 'active'),
    [creatorCertifications]
  );

  const activeCeremony = useMemo(() => {
    if (selectedCeremonyId) {
      return awardCeremonies.find((c) => c.id === selectedCeremonyId) || awardCeremonies[0] || null;
    }
    return awardCeremonies[0] || null;
  }, [awardCeremonies, selectedCeremonyId]);

  const ceremonyNominees = useMemo(() => {
    if (!activeCeremony) return [];
    return awardNominees.filter((n) => n.ceremonyId === activeCeremony.id);
  }, [awardNominees, activeCeremony]);

  const votedCategoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of myAwardVotes) {
      map.set(`${v.ceremonyId}::${v.category}`, v.nomineeId);
    }
    return map;
  }, [myAwardVotes]);

  const activeNetworksForCeremony = useMemo(() => {
    const active = networks.filter((n) => n.isActive);
    if (!activeCeremony?.allowedNetworkIds?.length) return active;
    const filtered = active.filter((n) => activeCeremony.allowedNetworkIds!.includes(n.id));
    return filtered.length > 0 ? filtered : active;
  }, [networks, activeCeremony]);

  const ceremonyTotalVotes = useMemo(
    () => ceremonyNominees.reduce((acc, n) => acc + (n.publicVotes || 0), 0),
    [ceremonyNominees]
  );

  const isPaidCeremony = activeCeremony?.voteMode === 'paid' && (activeCeremony.voteFee || 0) > 0;

  const copyText = (key: string, text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleVote = async (nom: AwardNominee) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    if (isPaidCeremony && activeCeremony && onSubmitVotePayment) {
      const unitFee = activeCeremony.voteFee || 0;
      setPaidVoteNominee(nom);
      setVoteQty(1);
      setDeclaredAmt(String(unitFee));
      setSelectedNetId(activeNetworksForCeremony[0]?.id || '');
      setSenderPhone('');
      setRefCode('');
      setProofPreview('');
      setVoteErr('');
      return;
    }
    setVotingNomineeId(nom.id);
    try {
      await onCastAwardVote(nom);
    } finally {
      setVotingNomineeId(null);
    }
  };

  const handleSubmitPaidVote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCeremony || !paidVoteNominee || !onSubmitVotePayment) return;
    setVoteErr('');
    const net =
      activeNetworksForCeremony.find((n) => n.id === selectedNetId) ||
      activeNetworksForCeremony[0];
    if (!net) {
      setVoteErr('Aucun moyen Mobile Money n’est configuré pour cette cérémonie.');
      return;
    }
    if (senderPhone.trim().length < 6) {
      setVoteErr('Indiquez le numéro ayant effectué le dépôt.');
      return;
    }
    if (refCode.trim().length < 3) {
      setVoteErr('Indiquez la référence de transaction reçue par SMS.');
      return;
    }
    const qty = Math.max(1, Math.min(1000, Math.round(voteQty)));
    const expected = qty * (activeCeremony.voteFee || 0);
    const declared = Math.max(0, Number(declaredAmt || expected));
    setSubmittingPaid(true);
    try {
      await onSubmitVotePayment({
        ceremony: activeCeremony,
        nominee: paidVoteNominee,
        votesCount: qty,
        network: net,
        senderPhone: senderPhone.trim(),
        referenceCode: refCode.trim(),
        declaredAmount: declared,
        screenshotPreview: proofPreview || undefined,
      });
      setPaidVoteNominee(null);
    } catch (err) {
      setVoteErr(err instanceof Error ? err.message : 'Erreur lors de la soumission.');
    } finally {
      setSubmittingPaid(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#2B1258] via-[#170E30] to-[#0E0A1C] border border-[#322658] p-6 md:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FFB800]">
            <Trophy className="w-4 h-4" />
            Écosystème Créateurs & Social Media Awards
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">
            Classements, Trophées, Certifications & Nouveaux Talents
          </h1>
          <p className="text-xs md:text-sm text-purple-100/75 leading-relaxed">
            Découvrez les classements officiels par catégorie et territoire (Côte d’Ivoire, Afrique, Monde), votez aux cérémonies Social Media Awards (1 vote vérifié par catégorie) et explorez les vitrines de récompenses.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#130E24] border border-[#241B40] rounded-xl overflow-x-auto">
        {(
          [
            { id: 'awards', label: 'Social Media Awards', icon: Crown },
            { id: 'charts', label: 'Social Media Charts', icon: Trophy },
            { id: 'editorial', label: 'Éditorial & Sponsorisé', icon: Megaphone },
            { id: 'showcase', label: 'Certifications & Trophées', icon: BadgeCheck },
            { id: 'talents', label: 'Nouveaux Talents', icon: Sparkles },
            { id: 'plans', label: 'Formules Créateurs', icon: ShieldCheck },
          ] as { id: EcosystemTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-[#8B2DF5]/25 text-white border border-[#8B2DF5]/40' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#FFB800]' : ''}`} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SOCIAL MEDIA AWARDS */}
      {tab === 'awards' && (
        <div className="space-y-6">
          {awardCeremonies.length === 0 ? (
            <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-10 text-center space-y-2">
              <Crown className="w-8 h-8 text-[#FFB800] mx-auto opacity-80" />
              <p className="text-sm font-semibold text-white">Aucune cérémonie publiée pour le moment</p>
              <p className="text-xs text-zinc-400">
                L’administration programme les cérémonies mensuelles, trimestrielles et annuelles depuis la console centrale.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {awardCeremonies.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCeremonyId(c.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer border ${
                      activeCeremony?.id === c.id
                        ? 'bg-[#FFB800] text-black border-[#FFB800]'
                        : 'bg-[#130E24] text-purple-100 border-[#241B40] hover:border-[#8B2DF5]'
                    }`}
                  >
                    {c.title} · {c.editionLabel}
                  </button>
                ))}
              </div>

              {activeCeremony && (
                <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#241B40] pb-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-extrabold text-white">{activeCeremony.title}</h2>
                        <span className="text-[11px] font-bold text-[#FFB800]">
                          {activeCeremony.editionLabel} ({activeCeremony.periodicity === 'annual' ? 'Annuelle' : activeCeremony.periodicity === 'quarterly' ? 'Trimestrielle' : 'Mensuelle'})
                        </span>
                        {activeCeremony.roundNumber && activeCeremony.roundNumber > 1 && (
                          <span className="text-[11px] font-semibold text-sky-300">
                            Session #{activeCeremony.roundNumber}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-purple-100/75 max-w-2xl">{activeCeremony.description}</p>
                      <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-400 pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#A855F7]" />
                          Votes : {activeCeremony.votingStart} → {activeCeremony.votingEnd}
                        </span>
                        <span>Cérémonie : {activeCeremony.ceremonyDate}</span>
                        <span className="text-[#1DB954] font-semibold">
                          Statut : {activeCeremony.status === 'voting' ? 'Votes ouverts' : activeCeremony.status === 'completed' ? 'Palmarès officiel' : activeCeremony.status === 'deliberation' ? 'Délibération du jury' : activeCeremony.status === 'nominations' ? 'Nominations' : 'En préparation'}
                        </span>
                      </div>
                    </div>

                    <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl px-4 py-3 text-right space-y-1 shrink-0">
                      <div className="text-[11px] font-bold text-white">
                        {isPaidCeremony
                          ? `Vote électoral payant · ${formatMoney(activeCeremony.voteFee || 0, paymentConfig.currencySymbol)}/vote`
                          : 'Vote public gratuit'}
                      </div>
                      <div className="text-xs text-[#FFB800] font-extrabold tabular-nums">
                        {ceremonyTotalVotes.toLocaleString('fr-FR')} vote{ceremonyTotalVotes > 1 ? 's' : ''} validé{ceremonyTotalVotes > 1 ? 's' : ''}
                      </div>
                      {isPaidCeremony && (
                        <div className="text-[10px] text-emerald-300">
                          Top 5 récompensé ({100 - (activeCeremony.platformSharePct ?? 30)}% de la cagnotte)
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-400 bg-zinc-950/70 border border-zinc-800 rounded-xl p-3">
                    <strong className="text-white">Règlement officiel :</strong> {activeCeremony.rules}{' '}
                    {isPaidCeremony
                      ? 'Les votes payants ne sont comptabilisés qu’après vérification et validation du dépôt Mobile Money par l’administration.'
                      : 'Un seul vote authentifié est autorisé par compte et par catégorie.'}
                  </p>

                  {activeCeremony.publishedForShare && activeCeremony.publicAnnouncement && (
                    <div className="bg-amber-500/10 border border-[#FFB800]/40 rounded-xl p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFB800]">
                          <Share2 className="w-4 h-4" />
                          Publication officielle validée (prête pour Facebook & réseaux)
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText('fb-announce', activeCeremony.publicAnnouncement || '')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFB800] text-black text-[11px] font-bold cursor-pointer"
                        >
                          {copiedKey === 'fb-announce' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedKey === 'fb-announce' ? 'Copié !' : 'Copier pour Facebook'}
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-xs text-amber-50/90 leading-relaxed">
                        {activeCeremony.publicAnnouncement}
                      </pre>
                    </div>
                  )}

                  {activeCeremony.categories.map((cat) => {
                    const list = ceremonyNominees
                      .filter((n) => n.category === cat)
                      .sort(
                        (a, b) =>
                          Number(b.isWinner) - Number(a.isWinner) ||
                          (a.finalRank ?? 999) - (b.finalRank ?? 999) ||
                          b.publicVotes - a.publicVotes
                      );
                    if (list.length === 0) return null;
                    const votedNomId = votedCategoryMap.get(`${activeCeremony.id}::${cat}`);
                    const catVotesTotal = list.reduce((acc, n) => acc + (n.publicVotes || 0), 0);
                    return (
                      <div key={cat} className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Award className="w-4 h-4 text-[#FFB800]" />
                            {cat}
                          </h3>
                          <span className="text-[11px] text-zinc-400 tabular-nums">
                            {catVotesTotal} vote{catVotesTotal > 1 ? 's' : ''} validé{catVotesTotal > 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {list.map((nom) => {
                            const isMyVote = !isPaidCeremony && votedNomId === nom.id;
                            const canVote =
                              activeCeremony.status === 'voting' && (isPaidCeremony || !votedNomId);
                            const pct =
                              catVotesTotal > 0 ? Math.round(((nom.publicVotes || 0) / catVotesTotal) * 100) : 0;
                            return (
                              <div
                                key={nom.id}
                                className={`p-4 rounded-xl border space-y-3 ${
                                  nom.isWinner
                                    ? 'bg-amber-500/10 border-[#FFB800]/60'
                                    : 'bg-zinc-950 border-zinc-800'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="text-sm font-bold text-white flex items-center gap-1.5">
                                      {nom.isWinner && <Crown className="w-4 h-4 text-[#FFB800]" />}
                                      {nom.finalRank ? (
                                        <span className="text-xs text-[#FFB800] font-extrabold">#{nom.finalRank}</span>
                                      ) : null}
                                      {nom.creatorName}
                                    </div>
                                    <div className="text-xs text-purple-200/75 mt-0.5">{nom.workTitle}</div>
                                  </div>
                                  {nom.isWinner && (
                                    <span className="text-[10px] font-bold text-[#FFB800]">Gagnant</span>
                                  )}
                                  {!nom.isWinner && isPaidCeremony && nom.finalRank && nom.finalRank <= 5 && (
                                    <span className="text-[10px] font-bold text-emerald-300">Top {nom.finalRank}</span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                                  <span>{nom.viewsSnapshot.toLocaleString('fr-FR')} vues</span>
                                  <span>·</span>
                                  <span>{nom.likesSnapshot.toLocaleString('fr-FR')} likes</span>
                                  {typeof nom.juryScore === 'number' && (
                                    <>
                                      <span>·</span>
                                      <span className="text-sky-300">Jury {nom.juryScore}/100</span>
                                    </>
                                  )}
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                                  <div
                                    className="h-full bg-[#FFB800] transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                {isPaidCeremony && (nom.estimatedRewardAmount || 0) > 0 && (
                                  <div className="text-[11px] text-emerald-300 font-semibold">
                                    Prime estimée Top-5 : {formatMoney(nom.estimatedRewardAmount || 0, paymentConfig.currencySymbol)}
                                  </div>
                                )}
                                <div className="flex items-center justify-between gap-2 pt-1">
                                  <span className="text-xs font-bold text-white tabular-nums">
                                    {nom.publicVotes} vote{nom.publicVotes > 1 ? 's' : ''} ({pct}%)
                                  </span>
                                  {isMyVote ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1DB954]">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Vote enregistré
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={!canVote || votingNomineeId === nom.id}
                                      onClick={() => handleVote(nom)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#8B2DF5] hover:bg-[#9D4BFF] disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      <Vote className="w-3.5 h-3.5" />
                                      {votingNomineeId === nom.id
                                        ? 'Envoi...'
                                        : isPaidCeremony
                                        ? 'Voter (Mobile Money)'
                                        : votedNomId
                                        ? 'Déjà voté'
                                        : 'Voter'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* Authenticated User's Paid Vote Deposits Status */}
                  {isAuthenticated && myVotePayments.filter((p) => p.ceremonyId === activeCeremony.id).length > 0 && (
                    <div className="border-t border-[#241B40] pt-4 space-y-2">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                        Mes dépôts de votes soumis
                      </h4>
                      <div className="space-y-2">
                        {myVotePayments
                          .filter((p) => p.ceremonyId === activeCeremony.id)
                          .map((vp) => (
                            <div
                              key={vp.id}
                              className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <strong className="text-white">{vp.nomineeName}</strong>
                                <span className="text-zinc-400 ml-2">
                                  {vp.votesCount} vote(s) · {formatMoney(vp.declaredAmount, paymentConfig.currencySymbol)} · Réf {vp.referenceCode}
                                </span>
                                {vp.adminNote && (
                                  <div className="text-[11px] text-zinc-400 mt-0.5">{vp.adminNote}</div>
                                )}
                              </div>
                              <span
                                className={`text-[11px] font-bold ${
                                  vp.status === 'approved'
                                    ? 'text-[#1DB954]'
                                    : vp.status === 'rejected'
                                    ? 'text-rose-400'
                                    : 'text-[#FFB800]'
                                }`}
                              >
                                {vp.status === 'approved'
                                  ? 'Validé & crédité'
                                  : vp.status === 'rejected'
                                  ? 'Refusé'
                                  : 'En vérification'}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: SOCIAL MEDIA CHARTS */}
      {tab === 'charts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={chartCatFilter}
              onChange={(e) => setChartCatFilter(e.target.value as 'all' | SocialChartCategory)}
              className="px-3.5 py-2 rounded-lg bg-[#130E24] border border-[#241B40] text-xs text-white"
            >
              <option value="all">Toutes les catégories</option>
              {(Object.keys(SOCIAL_CHART_CATEGORY_LABELS) as SocialChartCategory[]).map((k) => (
                <option key={k} value={k}>
                  {SOCIAL_CHART_CATEGORY_LABELS[k]}
                </option>
              ))}
            </select>
            <select
              value={chartScopeFilter}
              onChange={(e) => setChartScopeFilter(e.target.value as 'all' | ChartScopeLevel)}
              className="px-3.5 py-2 rounded-lg bg-[#130E24] border border-[#241B40] text-xs text-white"
            >
              <option value="all">Tous les territoires</option>
              {(Object.keys(CHART_SCOPE_LABELS) as ChartScopeLevel[]).map((k) => (
                <option key={k} value={k}>
                  {CHART_SCOPE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          {publishedCharts.length === 0 ? (
            <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-10 text-center text-xs text-zinc-400">
              Aucun classement officiel publié pour ces filtres pour l’instant.
            </div>
          ) : (
            <div className="space-y-5">
              {publishedCharts.map((ch) => (
                <div key={ch.id} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#241B40] pb-3">
                    <div>
                      <h3 className="text-base font-extrabold text-white">{ch.title}</h3>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400 mt-0.5">
                        <span>{SOCIAL_CHART_CATEGORY_LABELS[ch.category]}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-[#FFB800]">
                          <MapPin className="w-3 h-3" /> {CHART_SCOPE_LABELS[ch.scopeLevel]} — {ch.territoryLabel}
                        </span>
                        <span>·</span>
                        <span>Période : {ch.periodLabel}</span>
                      </div>
                    </div>
                    <span className="text-[11px] text-[#1DB954] font-semibold">Validé officiellement</span>
                  </div>
                  <div className="divide-y divide-zinc-800/60">
                    {ch.entries.map((entry) => (
                      <div key={`${ch.id}-${entry.creatorUid}-${entry.rank}`} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 text-center font-extrabold text-sm text-[#FFB800]">#{entry.rank}</span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">{entry.creatorName}</div>
                            {entry.trackTitle && (
                              <div className="text-xs text-zinc-400 truncate">{entry.trackTitle}</div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-zinc-300 tabular-nums">
                          <span>{entry.views.toLocaleString('fr-FR')} vues</span>
                          <span>{entry.interactions.toLocaleString('fr-FR')} interactions</span>
                          <span className="text-[#1DB954] font-semibold">{entry.movement}</span>
                          {entry.awardsCount > 0 && (
                            <span className="text-[#FFB800] font-semibold">{entry.awardsCount} trophée(s)</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EDITORIAL VS SPONSORED (CLEARLY SEPARATED) */}
      {tab === 'editorial' && (
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#A855F7]" />
              A. Sélection éditoriale (choisie par la rédaction)
            </h2>
            {activeEditorial.length === 0 ? (
              <div className="bg-[#130E24] border border-[#241B40] rounded-xl p-6 text-xs text-zinc-400">
                Aucune mise en avant éditoriale active.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeEditorial.map((item) => (
                  <div key={item.id} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#A855F7]">
                      {KIND_LABELS[item.kind]}
                    </span>
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <p className="text-xs text-zinc-400">{item.description}</p>
                    {item.targetLabel && (
                      <div className="text-xs text-purple-200 font-medium">Cible : {item.targetLabel}</div>
                    )}
                    {(item.startDate || item.endDate) && (
                      <div className="text-[10px] text-zinc-500">
                        {item.startDate || '...'} → {item.endDate || 'Indéterminé'}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#FFB800]" />
              B. Promotions sponsorisées (campagnes publicitaires payantes)
            </h2>
            {activeSponsored.length === 0 ? (
              <div className="bg-[#130E24] border border-[#241B40] rounded-xl p-6 text-xs text-zinc-400">
                Aucune campagne sponsorisée active en ce moment.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeSponsored.map((ad) => (
                  <div key={ad.id} className="bg-[#130E24] border border-[#FFB800]/40 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFB800]">
                        Sponsorisé
                      </span>
                      <span className="text-[10px] text-zinc-500">{ad.advertiserName}</span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{ad.title}</h3>
                    {ad.description && <p className="text-xs text-zinc-400">{ad.description}</p>}
                    {ad.targetUrl && isSafeExternalUrl(ad.targetUrl) && (
                      <a
                        href={ad.targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs font-semibold text-[#FFB800] hover:underline pt-1"
                      >
                        {ad.ctaLabel || 'Découvrir'} →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CERTIFICATIONS & TROPHY SHOWCASE */}
      {tab === 'showcase' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-sky-400" />
              Créateurs certifiés ({activeCertifications.length})
            </h2>
            <p className="text-[11px] text-zinc-400">
              Les certifications sont attribuées exclusivement par l’administration après examen transparent. Un abonnement payant n’accorde jamais automatiquement une certification.
            </p>
            {activeCertifications.length === 0 ? (
              <p className="text-xs text-zinc-500">Aucune certification attribuée pour le moment.</p>
            ) : (
              <div className="space-y-2.5">
                {activeCertifications.map((cert) => (
                  <div key={cert.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span style={{ color: cert.color }}>{cert.symbol}</span>
                        <span>{cert.creatorName}</span>
                      </div>
                      <div className="text-xs text-zinc-400">{cert.typeName} · {cert.reason}</div>
                    </div>
                    <span className="text-[10px] text-zinc-500 whitespace-nowrap">
                      {cert.grantedAt.slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#FFB800]" />
              Vitrine de récompenses & Trophées ({creatorTrophies.length})
            </h2>
            {creatorTrophies.length === 0 ? (
              <p className="text-xs text-zinc-500">Aucun trophée officiel remis pour le moment.</p>
            ) : (
              <div className="space-y-3">
                {creatorTrophies.map((aw) => (
                  <div key={aw.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex items-start gap-3">
                    {aw.customImageDataUrl ? (
                      <img
                        src={aw.customImageDataUrl}
                        alt={aw.trophyName}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-amber-500/40"
                      />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${aw.accentColor}22`, color: aw.accentColor }}
                      >
                        {renderTrophyIcon(aw.iconStyle)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-sm font-bold text-white">{aw.trophyName}</div>
                      <div className="text-xs text-purple-200">{aw.creatorName}</div>
                      <div className="text-[11px] text-zinc-400">{aw.reason}</div>
                      {aw.rewardValueLabel && (
                        <div className="text-[10px] text-[#1DB954]">{aw.rewardValueLabel}</div>
                      )}
                      {aw.catalogCardDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewAward(aw)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FFB800] hover:underline pt-1 cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" /> Voir la carte catalogue officielle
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

      {/* TAB 5: NEW TALENTS PROGRAM */}
      {tab === 'talents' && (
        <div className="space-y-4">
          <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-sky-400" />
              Programme Nouveaux Talents
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Tout créateur émergent peut être repéré, invité et promu temporairement même sans disposer d’une grande audience.
            </p>
          </div>
          {newTalentPicks.length === 0 ? (
            <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-10 text-center text-xs text-zinc-400">
              Aucun nouveau talent mis en lumière pour le moment.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {newTalentPicks.map((pick) => (
                <div key={pick.id} className="bg-[#130E24] border border-sky-500/30 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-sky-400 uppercase">{pick.badgeLabel}</span>
                    <span className="text-[10px] text-zinc-500">
                      {pick.status === 'promoted' ? 'Promu' : pick.status === 'invited' ? 'Invité' : 'Repéré'}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{pick.creatorName}</h3>
                  {pick.trackTitle && <div className="text-xs text-purple-200">{pick.trackTitle}</div>}
                  <p className="text-xs text-zinc-400">{pick.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: CREATOR SUBSCRIPTION PLANS */}
      {tab === 'plans' && (
        <div className="space-y-4">
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 text-xs text-amber-200">
            <strong>Transparence :</strong> aucun abonnement ne garantit artificiellement des vues, des likes, un classement ou une certification officielle.
          </div>
          {creatorPlans.length === 0 ? (
            <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-10 text-center text-xs text-zinc-400">
              Les 4 formules créateurs (Gratuit, Starter, Pro, Premium) seront bientôt disponibles.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {creatorPlans.map((plan) => {
                const discounted =
                  plan.discountPct && plan.discountPct > 0
                    ? Math.round(plan.price * (1 - plan.discountPct / 100))
                    : plan.price;
                return (
                  <div
                    key={plan.id}
                    className={`bg-[#130E24] border rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                      plan.isPopular ? 'border-[#FFB800]/60' : 'border-[#241B40]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-extrabold text-white">{plan.name}</h3>
                        {plan.discountPct ? (
                          <span className="text-[10px] font-bold text-[#1DB954]">-{plan.discountPct}%</span>
                        ) : null}
                      </div>
                      <div className="text-2xl font-extrabold text-white">
                        {discounted === 0 ? 'Gratuit' : formatMoney(discounted, paymentConfig.currencySymbol)}
                        {plan.price > 0 && (
                          <span className="text-xs font-normal text-zinc-400">
                            /{plan.billingCycle === 'yearly' ? 'an' : 'mois'}
                          </span>
                        )}
                      </div>
                      {plan.trialDays && plan.trialDays > 0 ? (
                        <div className="text-[11px] text-sky-400 font-semibold">
                          Essai gratuit : {plan.trialDays} jours
                        </div>
                      ) : null}
                      <p className="text-xs text-zinc-400">{plan.tagline}</p>
                      <div className="text-[11px] text-purple-200 font-medium space-y-1">
                        {typeof plan.maxVideosPerMonth === 'number' && (
                          <div>Quota vidéo : {plan.maxVideosPerMonth}/mois</div>
                        )}
                        {plan.limits?.storageGb ? (
                          <div>Stockage : {plan.limits.storageGb} Go</div>
                        ) : null}
                      </div>
                      <ul className="space-y-1.5 text-xs text-zinc-300">
                        {plan.features.map((f, i) => (
                          <li key={`${plan.id}-${i}`} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#1DB954] shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectPlan(plan)}
                      className={`w-full py-2.5 rounded-full text-xs font-bold cursor-pointer ${
                        plan.price === 0
                          ? 'bg-zinc-800 hover:bg-zinc-700 text-white'
                          : 'bg-[#FFB800] hover:bg-[#ffc62e] text-black'
                      }`}
                    >
                      {plan.price === 0 ? 'Inclus gratuitement' : 'Choisir cette formule'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PAID ELECTORAL VOTE DEPOSIT MODAL */}
      {paidVoteNominee && activeCeremony && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitPaidVote}
            className="w-full max-w-lg bg-[#130E24] border border-[#322658] rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Voter pour {paidVoteNominee.creatorName}
                </h3>
                <p className="text-xs text-purple-200/80">
                  {paidVoteNominee.workTitle} · {paidVoteNominee.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaidVoteNominee(null)}
                className="p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Nombre de votes</span>
                <div className="flex items-center gap-1.5">
                  {[1, 5, 10, 25].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setVoteQty(q);
                        setDeclaredAmt(String(q * (activeCeremony.voteFee || 0)));
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        voteQty === q ? 'bg-[#FFB800] text-black' : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={voteQty}
                  onChange={(e) => {
                    const next = Math.max(1, Math.min(1000, Number(e.target.value) || 1));
                    setVoteQty(next);
                    setDeclaredAmt(String(next * (activeCeremony.voteFee || 0)));
                  }}
                  className="w-28 px-3 py-1.5 rounded-lg bg-[#130E24] border border-zinc-800 text-white font-bold"
                />
                <div className="text-right">
                  <div className="text-[11px] text-zinc-400">Montant total à déposer</div>
                  <div className="text-lg font-extrabold text-[#FFB800] tabular-nums">
                    {formatMoney(voteQty * (activeCeremony.voteFee || 0), paymentConfig.currencySymbol)}
                  </div>
                </div>
              </div>
            </div>

            {/* Selectable Mobile Money Network */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#1DB954]" />
                Choisir un numéro Mobile Money de réception
              </div>
              {activeNetworksForCeremony.length === 0 ? (
                <p className="text-xs text-rose-300">
                  Aucun numéro de réception actif pour le moment. Contactez le support Sonora.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeNetworksForCeremony.map((net) => {
                    const selected = (selectedNetId || activeNetworksForCeremony[0]?.id) === net.id;
                    return (
                      <div
                        key={net.id}
                        onClick={() => setSelectedNetId(net.id)}
                        className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2 ${
                          selected ? 'border-[#1DB954] bg-emerald-500/10' : 'border-zinc-800 bg-zinc-950'
                        }`}
                      >
                        <div className="text-xs">
                          <div className="font-bold text-white">{net.name}</div>
                          <div className="font-mono text-[#FFB800]">{net.accountNumber}</div>
                          <div className="text-[11px] text-zinc-400">{net.accountName}</div>
                        </div>
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            copyText(`net-${net.id}`, net.accountNumber);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-800 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          {copiedKey === `net-${net.id}` ? <Check className="w-3 h-3 text-[#1DB954]" /> : <Copy className="w-3 h-3" />}
                          {copiedKey === `net-${net.id}` ? 'Copié' : 'Copier'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="text-zinc-400">Numéro ayant effectué le dépôt</span>
                <input
                  type="text"
                  required
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="Ex. +225 07..."
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-zinc-400">Référence de transaction</span>
                <input
                  type="text"
                  required
                  value={refCode}
                  onChange={(e) => setRefCode(e.target.value)}
                  placeholder="Ex. MP240812..."
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white font-mono"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="text-zinc-400">Montant déposé ({paymentConfig.currencySymbol})</span>
                <input
                  type="number"
                  required
                  min={0}
                  value={declaredAmt}
                  onChange={(e) => setDeclaredAmt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white font-bold"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-zinc-400">Capture de confirmation</span>
                <label className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg bg-zinc-950 border border-dashed border-zinc-700 text-zinc-200 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#FFB800]" />
                  <span>{proofPreview ? 'Capture ajoutée ✓' : 'Joindre une image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (ev) => {
                      const f = ev.target.files?.[0];
                      if (!f) return;
                      try {
                        setProofPreview(await compressProofImage(f));
                      } catch {
                        setVoteErr('Impossible de compresser la capture.');
                      }
                    }}
                  />
                </label>
              </label>
            </div>

            {proofPreview && (
              <img
                src={proofPreview}
                alt="Preuve de dépôt"
                className="w-full max-h-40 object-contain rounded-lg border border-zinc-800 bg-black"
              />
            )}

            {voteErr && (
              <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                {voteErr}
              </p>
            )}

            <p className="text-[11px] text-zinc-400">
              Vos votes seront automatiquement crédités au candidat dès vérification et validation de votre dépôt par l’équipe Sonora.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaidVoteNominee(null)}
                className="px-4 py-2 rounded-full bg-zinc-800 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submittingPaid || activeNetworksForCeremony.length === 0}
                className="px-5 py-2 rounded-full bg-[#FFB800] hover:bg-[#ffc62e] disabled:opacity-50 text-black text-xs font-bold cursor-pointer"
              >
                {submittingPaid ? 'Envoi...' : 'Soumettre mon dépôt de vote'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TROPHY CATALOG CARD FULL PREVIEW MODAL */}
      {previewAward?.catalogCardDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewAward(null)}
        >
          <div
            className="max-w-md w-full bg-[#130E24] border border-[#FFB800]/50 rounded-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-white">{previewAward.trophyName}</strong>
              <button
                type="button"
                onClick={() => setPreviewAward(null)}
                className="p-1.5 rounded-full bg-zinc-900 text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewAward.catalogCardDataUrl}
              alt={previewAward.trophyName}
              className="w-full rounded-xl border border-zinc-800"
            />
            <p className="text-xs text-zinc-300">
              Décerné à <strong className="text-white">{previewAward.creatorName}</strong> — {previewAward.reason}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
