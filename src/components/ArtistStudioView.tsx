import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BadgeCheck,
  Banknote,
  BarChart2,
  Coins,
  LayoutDashboard,
  MessageSquare,
  Music,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ANALYTICS_SERIES,
  ASSETS,
  RETENTION_SERIES,
  TRAFFIC_SOURCES,
} from '../data/seedData';
import {
  ArtistComment,
  ArtistPayout,
  CommerceConfig,
  PaymentConfig,
  PaymentNetwork,
  SaleLedgerEntry,
  Track,
  UserProfile,
} from '../types';
import { formatDuration } from '../utils/audioEngine';
import { formatMoney } from '../utils/mediaStorage';
import {
  computeArtistBalances,
  formatTsDate,
  PAYOUT_STATUS_META,
} from '../utils/financeEngine';
import { CoverArt } from './CoverArt';

type StudioTab = 'dashboard' | 'content' | 'analytics' | 'revenue' | 'comments';
type TimeRange = '7d' | '28d' | '90d' | '12m';
type MetricKey = 'streams' | 'watchHours' | 'subscribers' | 'revenue';

interface ArtistStudioViewProps {
  tracks: Track[];
  comments: ArtistComment[];
  paymentConfig: PaymentConfig;
  commerceConfig?: CommerceConfig;
  paymentNetworks?: PaymentNetwork[];
  salesLedger?: SaleLedgerEntry[];
  artistPayouts?: ArtistPayout[];
  userProfile: UserProfile | null;
  allUsers?: UserProfile[];
  artistDisplayName: string;
  currentUid?: string;
  followersBonus: number;
  isAdmin?: boolean;
  isAuthenticated: boolean;
  onPlayTrack: (track: Track) => void;
  onOpenPublish: () => void;
  onOpenVerification: () => void;
  onOpenSubscriptions: () => void;
  onDeleteTrack: (trackId: string) => Promise<void>;
  onAddComment: (track: Track, content: string) => Promise<void>;
  onRequestPayout?: (payload: {
    operatorName: string;
    beneficiaryName: string;
    destinationNumber: string;
    requestedAmount: number;
    artistNote?: string;
  }) => Promise<void>;
  onRequireAuth: () => void;
}

const STUDIO_NAV: { id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'content', label: 'Contenu', icon: Music },
  { id: 'analytics', label: 'Statistiques', icon: BarChart2 },
  { id: 'revenue', label: 'Revenus', icon: Coins },
  { id: 'comments', label: 'Commentaires', icon: MessageSquare },
];

export const ArtistStudioView: React.FC<ArtistStudioViewProps> = ({
  tracks,
  comments,
  paymentConfig,
  commerceConfig,
  paymentNetworks = [],
  salesLedger = [],
  artistPayouts = [],
  userProfile,
  allUsers = [],
  artistDisplayName,
  currentUid,
  followersBonus,
  isAdmin = false,
  isAuthenticated,
  onPlayTrack,
  onOpenPublish,
  onOpenVerification,
  onOpenSubscriptions,
  onDeleteTrack,
  onAddComment,
  onRequestPayout,
  onRequireAuth,
}) => {
  const [tab, setTab] = useState<StudioTab>('dashboard');
  const [range, setRange] = useState<TimeRange>('28d');
  const [metric, setMetric] = useState<MetricKey>('streams');
  const [commentText, setCommentText] = useState('');
  const [commentTrackId, setCommentTrackId] = useState(tracks[0]?.id || '');

  // Manual payout request form state
  const activeOps = useMemo(() => {
    const names = paymentNetworks.filter((n) => n.isActive).map((n) => n.name);
    return names.length > 0 ? names : ['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money'];
  }, [paymentNetworks]);
  const [payoutOperator, setPayoutOperator] = useState<string>(activeOps[0] || 'Wave');
  const [payoutBeneficiary, setPayoutBeneficiary] = useState<string>(artistDisplayName);
  const [payoutNumber, setPayoutNumber] = useState<string>('');
  const [payoutAmount, setPayoutAmount] = useState<string>('');
  const [payoutNote, setPayoutNote] = useState<string>('');
  const [payoutError, setPayoutError] = useState<string>('');
  const [payoutOk, setPayoutOk] = useState<string>('');
  const [payoutSaving, setPayoutSaving] = useState(false);

  const balances = useMemo(
    () => computeArtistBalances(currentUid, salesLedger, artistPayouts),
    [currentUid, salesLedger, artistPayouts]
  );
  const payoutThreshold = commerceConfig?.payoutThreshold ?? 10000;
  const payoutDelayLabel =
    commerceConfig?.payoutDelayLabel || '2 à 5 jours ouvrés après vérification';

  const chartData = ANALYTICS_SERIES[range];
  const limits = userProfile?.activeLimits || {
    monthlyUploads: 5,
    boostCredits: 0,
    maxCatalogs: 2,
    storageGb: 1,
    aiInsightsPerMonth: 2,
    analyticsDepth: '7 jours',
  };
  const uploadsUsed = userProfile?.uploadsThisMonth || 0;
  const boostCredits = userProfile?.boostCredits ?? limits.boostCredits;

  const totalStreams = useMemo(
    () => tracks.reduce((sum, t) => sum + (t.playsCount || 0), 0),
    [tracks]
  );
  const totalLikes = useMemo(
    () => tracks.reduce((sum, t) => sum + (t.likesCount || 0), 0),
    [tracks]
  );
  const avgRetention = useMemo(() => {
    if (tracks.length === 0) return 0;
    return Math.round(
      tracks.reduce((sum, t) => sum + (t.retentionPct || 75), 0) / tracks.length
    );
  }, [tracks]);
  const monetizedTracks = useMemo(
    () => tracks.filter((t) => t.isMonetized),
    [tracks]
  );
  const isArtistMonetized = Boolean(userProfile?.isMonetized || monetizedTracks.length > 0);
  const estimatedRevenue = balances.totalArtistEarned;
  const latestTrack = [...tracks].sort((a, b) => b.playsCount - a.playsCount)[0];

  // Real geographic & age breakdown from actual user profiles (never fake invented cities)
  const audiencePool = useMemo(() => {
    const pool = allUsers.length > 0 ? allUsers : userProfile ? [userProfile] : [];
    return pool;
  }, [allUsers, userProfile]);

  const realLocations = useMemo(() => {
    const counts = new Map<string, number>();
    audiencePool.forEach((u) => {
      const label = [u.city, u.country].filter(Boolean).join(', ');
      if (label) counts.set(label, (counts.get(label) || 0) + 1);
    });
    const total = Array.from(counts.values()).reduce((a, b) => a + b, 0);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([location, count]) => ({
        location,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }));
  }, [audiencePool]);

  const realAgeGroups = useMemo(() => {
    const counts = new Map<string, number>();
    audiencePool.forEach((u) => {
      if (u.ageGroup) counts.set(u.ageGroup, (counts.get(u.ageGroup) || 0) + 1);
    });
    const total = Array.from(counts.values()).reduce((a, b) => a + b, 0);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([age, count]) => ({
        age,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }));
  }, [audiencePool]);

  const metricDefs: { key: MetricKey; label: string; value: string; delta: string }[] = [
    {
      key: 'streams',
      label: 'Écoutes',
      value: new Intl.NumberFormat('fr-FR').format(
        chartData.reduce((s, d) => s + d.streams, 0)
      ),
      delta: '+24,8 % vs période préc.',
    },
    {
      key: 'watchHours',
      label: 'Durée d’écoute (h)',
      value: new Intl.NumberFormat('fr-FR').format(
        chartData.reduce((s, d) => s + d.watchHours, 0)
      ),
      delta: '+18,2 % vs période préc.',
    },
    {
      key: 'subscribers',
      label: 'Nouveaux abonnés',
      value: `+${new Intl.NumberFormat('fr-FR').format(
        chartData.reduce((s, d) => s + d.subscribers, 0) + followersBonus
      )}`,
      delta: '+31,4 % vs période préc.',
    },
    {
      key: 'revenue',
      label: 'Revenus estimés',
      value: formatMoney(estimatedRevenue, paymentConfig.currencySymbol),
      delta: '+21,6 % vs période préc.',
    },
  ];

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    const trk = tracks.find((t) => t.id === commentTrackId) || tracks[0];
    if (!trk || !commentText.trim()) return;
    await onAddComment(trk, commentText.trim());
    setCommentText('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div className="flex items-center gap-3.5 min-w-0">
          <CoverArt
            src={ASSETS.artistAvatar}
            alt={artistDisplayName}
            className="w-11 h-11"
            rounded="rounded-full"
          />
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-bold text-white truncate flex items-center gap-2">
              <span>Sonora Studio · {artistDisplayName}</span>
              {(userProfile?.artistVerified || isAdmin) && (
                <BadgeCheck className="w-5 h-5 text-sky-400 shrink-0" />
              )}
            </h1>
            <p className="text-xs text-zinc-400">
              Offre :{' '}
              {isAdmin ? (
                <span className="text-[#1db954] font-semibold">Administrateur Illimité</span>
              ) : (
                userProfile?.activePlanName || 'Découverte Libre'
              )}{' '}
              · Publications :{' '}
              <span className="font-mono text-zinc-200">
                {isAdmin
                  ? 'Illimité'
                  : `${uploadsUsed}/${limits.monthlyUploads >= 999 ? '∞' : limits.monthlyUploads}`}
              </span>{' '}
              · Boosts :{' '}
              <span className="font-mono text-[#1db954]">{isAdmin ? '∞' : boostCredits}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          {!userProfile?.artistVerified && !isAdmin && (
            <button
              onClick={onOpenVerification}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-sky-500/50 text-sky-300 hover:bg-sky-500/10 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BadgeCheck className="w-4 h-4" />
              {userProfile?.verificationStatus === 'pending'
                ? 'Vérification en cours'
                : 'Demander la vérification'}
            </button>
          )}
          <button
            onClick={onOpenPublish}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            Publier une chanson
          </button>
        </div>
      </div>

      {/* Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-6 items-start">
        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {STUDIO_NAV.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left ${
                  active
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#1db954]' : ''}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-6">
          {tab === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-[#121212] border border-zinc-800/80 rounded-xl p-5 space-y-4">
                  <p className="text-sm font-bold text-white">Performance de la dernière sortie</p>
                  {latestTrack && (
                    <>
                      <div className="relative rounded-lg overflow-hidden">
                        <CoverArt
                          src={latestTrack.coverPreview || latestTrack.coverUrl}
                          alt={latestTrack.title}
                          theme={latestTrack.coverTheme}
                          className="w-full h-36"
                          rounded="rounded-lg"
                        />
                        <button
                          onClick={() => onPlayTrack(latestTrack)}
                          className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#1db954] text-black flex items-center justify-center cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-black ml-0.5" />
                        </button>
                      </div>
                      <div>
                        <p className="font-bold text-white truncate">{latestTrack.title}</p>
                        <p className="text-xs text-zinc-400">{latestTrack.album || latestTrack.genre}</p>
                      </div>
                      <div className="space-y-2 text-xs pt-2 border-t border-zinc-800/70">
                        <div className="flex justify-between">
                          <span className="text-zinc-400">Classement écoutes</span>
                          <span className="font-mono text-white">1 sur {tracks.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400">Écoutes totales</span>
                          <span className="font-mono tabular-nums text-white">
                            {new Intl.NumberFormat('fr-FR').format(latestTrack.playsCount)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400">Rétention moyenne</span>
                          <span className="font-mono tabular-nums text-[#1db954]">
                            {latestTrack.retentionPct || 80} %
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                  <button
                    onClick={() => setTab('analytics')}
                    className="text-xs font-semibold text-[#1db954] hover:underline cursor-pointer"
                  >
                    Voir les statistiques détaillées
                  </button>
                </div>

                <div className="bg-[#121212] border border-zinc-800/80 rounded-xl p-5 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <p className="text-sm font-bold text-white">Données analytiques du profil</p>
                    <div>
                      <p className="text-xs text-zinc-400">Abonnés actuels</p>
                      <p className="text-3xl font-extrabold font-mono tabular-nums text-white mt-0.5">
                        {new Intl.NumberFormat('fr-FR').format(94210 + followersBonus)}
                      </p>
                      <p className="text-xs text-[#1db954] mt-0.5">
                        +{new Intl.NumberFormat('fr-FR').format(4620 + followersBonus)} sur 28 jours
                      </p>
                    </div>
                    <div className="pt-4 border-t border-zinc-800/70 space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Écoutes cumulées</span>
                        <span className="font-mono tabular-nums text-white">
                          {new Intl.NumberFormat('fr-FR').format(totalStreams)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Mentions J’aime</span>
                        <span className="font-mono tabular-nums text-white">
                          {new Intl.NumberFormat('fr-FR').format(totalLikes)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Rétention moyenne</span>
                        <span className="font-mono tabular-nums text-white">{avgRetention} %</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Profondeur stats</span>
                        <span className="font-mono text-[#1db954]">{limits.analyticsDepth}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setTab('revenue')}
                    className="text-xs font-semibold text-[#1db954] hover:underline text-left cursor-pointer"
                  >
                    Ouvrir l’onglet Revenus
                  </button>
                </div>

                <div className="bg-[#121212] border border-zinc-800/80 rounded-xl p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <p className="text-sm font-bold text-white">Commentaires récents</p>
                    <div className="space-y-3">
                      {comments.slice(0, 3).map((cmt) => (
                        <div key={cmt.id} className="pb-3 last:pb-0 border-b last:border-b-0 border-zinc-800/60">
                          <p className="text-xs font-semibold text-white">
                            {cmt.authorName}{' '}
                            <span className="text-zinc-500 font-normal">· {cmt.trackTitle}</span>
                          </p>
                          <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{cmt.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => setTab('comments')}
                    className="text-xs font-semibold text-[#1db954] hover:underline text-left cursor-pointer"
                  >
                    Afficher tous les commentaires
                  </button>
                </div>
              </div>

              <div className="bg-[#130E24] border border-[#241B40] rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-white">
                      Évolution des écoutes & performance
                    </h2>
                    <p className="text-xs text-purple-200/60 mt-0.5">
                      Monétisation :{' '}
                      <span className={isArtistMonetized ? 'text-[#1DB954] font-semibold' : 'text-[#FFB800] font-semibold'}>
                        {isArtistMonetized
                          ? 'Activée par l’administration'
                          : 'Non activée (contrôlée manuellement par l’admin)'}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-[#0D0819] border border-[#241B40] rounded-xl">
                    {(['7d', '28d', '90d', '12m'] as TimeRange[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => setRange(r)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          range === r ? 'bg-[#8B2DF5] text-white' : 'text-purple-200/60 hover:text-white'
                        }`}
                      >
                        {r === '7d' ? '7 j' : r === '28d' ? '28 j' : r === '90d' ? '90 j' : '12 mois'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="sonoraAreaViolet" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8B2DF5" stopOpacity={0.55} />
                          <stop offset="95%" stopColor="#8B2DF5" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#241B40" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" stroke="#9F8FC4" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#9F8FC4" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#130E24', borderColor: '#3B266D', borderRadius: 12, fontSize: 12 }}
                      />
                      <Area type="monotone" dataKey="streams" name="Écoutes" stroke="#A855F7" strokeWidth={3} fill="url(#sonoraAreaViolet)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gold Trophy Banner matching Sonora reference */}
              <div className="rounded-3xl bg-gradient-to-r from-[#2B145A] via-[#4C1D95]/60 to-[#9A3412]/70 border border-[#FFB800]/30 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <p className="text-lg font-display font-extrabold text-white">
                    Gagnez plus avec Sonora !
                  </p>
                  <p className="text-xs text-purple-100/80 max-w-md">
                    Boostez vos chansons pour apparaître dans les Tops IA. Les statistiques ne garantissent pas de paiement automatique : la monétisation est validée par l’équipe Sonora.
                  </p>
                </div>
                <button
                  onClick={onOpenSubscriptions}
                  className="px-6 py-2.5 rounded-full bg-[#FFB800] hover:bg-amber-300 text-[#090612] font-extrabold text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  Découvrir les Boosts
                </button>
              </div>
            </>
          )}

          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white">Statistiques du catalogue</h2>
                <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg">
                  {(['7d', '28d', '90d', '12m'] as TimeRange[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => setRange(r)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        range === r ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {r === '7d' ? '7 jours' : r === '28d' ? '28 jours' : r === '90d' ? '90 jours' : '12 mois'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#121212] border border-zinc-800/80 rounded-xl overflow-hidden">
                <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-zinc-800/80">
                  {metricDefs.map((m) => (
                    <button
                      key={m.key}
                      onClick={() => setMetric(m.key)}
                      className={`p-4 text-left transition-colors border-b-2 cursor-pointer ${
                        metric === m.key
                          ? 'bg-zinc-800/60 border-[#1db954]'
                          : 'border-transparent hover:bg-zinc-900/60'
                      }`}
                    >
                      <p className="text-xs text-zinc-400">{m.label}</p>
                      <p className="text-xl font-extrabold font-mono tabular-nums text-white mt-1 truncate">
                        {m.value}
                      </p>
                      <p className="text-[11px] text-[#1db954] mt-1">{m.delta}</p>
                    </button>
                  ))}
                </div>
                <div className="p-5 h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
                      <defs>
                        <linearGradient id="metricGrad2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1db954" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#1db954" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: 10, fontSize: 12 }}
                      />
                      <Area type="monotone" dataKey={metric} stroke="#1db954" strokeWidth={2.5} fill="url(#metricGrad2)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#121212] border border-zinc-800/80 rounded-xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white">Rétention moyenne de l’audience (%)</h3>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={RETENTION_SERIES} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                        <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="pos" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis domain={[0, 100]} stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: 10, fontSize: 12 }} />
                        <Line type="monotone" dataKey="retention" name="Rétention %" stroke="#1db954" strokeWidth={2.5} dot={{ r: 3, fill: '#1db954' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#121212] border border-zinc-800/80 rounded-xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white">Sources de trafic</h3>
                  <div className="space-y-3.5 pt-1">
                    {TRAFFIC_SOURCES.map((src) => (
                      <div key={src.source} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-300">{src.source}</span>
                          <span className="font-mono tabular-nums text-zinc-400">{src.pct} %</span>
                        </div>
                        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                          <div className="h-full bg-[#1db954] rounded-full" style={{ width: `${src.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white">
                    Localisation réelle de l’audience (pays / villes)
                  </h3>
                  {realLocations.length === 0 ? (
                    <p className="text-xs text-purple-200/60">
                      Aucune donnée géographique renseignée pour le moment. Les auditeurs peuvent
                      indiquer leur pays et ville dans Paramètres → Mon profil.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {realLocations.map((c) => (
                        <div key={c.location} className="space-y-1 p-3 rounded-xl bg-[#0D0819] border border-[#241B40]">
                          <p className="text-xs font-semibold text-white truncate">{c.location}</p>
                          <p className="text-lg font-mono font-bold tabular-nums text-[#A855F7]">
                            {c.pct} %
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-purple-200/55">
                            {c.count} auditeur{c.count > 1 ? 's' : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white">
                    Tranches d’âge réelles des auditeurs
                  </h3>
                  {realAgeGroups.length === 0 ? (
                    <p className="text-xs text-purple-200/60">
                      Aucune tranche d’âge renseignée pour l’instant. Les utilisateurs peuvent la
                      compléter dans Paramètres.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {realAgeGroups.map((a) => (
                        <div key={a.age} className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-white">{a.age}</span>
                            <span className="font-mono text-purple-200/70">
                              {a.pct} % ({a.count})
                            </span>
                          </div>
                          <div className="h-2 bg-[#241B40] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#8B2DF5] to-[#FF007A] rounded-full"
                              style={{ width: `${a.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'content' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white">Contenu du catalogue</h2>
                <button
                  onClick={onOpenPublish}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Publier un titre
                </button>
              </div>
              <div className="bg-[#121212] border border-zinc-800/80 rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left min-w-[640px]">
                  <thead className="text-xs text-zinc-500 border-b border-zinc-800/80">
                    <tr>
                      <th className="py-3 px-4 font-medium">Titre</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Écoutes</th>
                      <th className="py-3 px-4 font-medium text-right">J’aime</th>
                      <th className="py-3 px-4 font-medium text-right">Durée</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tracks.map((trk) => {
                      const canDelete = currentUid && trk.ownerUid === currentUid;
                      return (
                        <tr key={trk.id} className="border-b last:border-b-0 border-zinc-800/50 hover:bg-zinc-800/40">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <CoverArt src={trk.coverPreview || trk.coverUrl} alt={trk.title} theme={trk.coverTheme} className="w-10 h-10" />
                              <div className="min-w-0">
                                <p className="font-semibold text-white truncate max-w-[200px]">{trk.title}</p>
                                <p className="text-xs text-zinc-400 truncate">
                                  {trk.artistName} · {trk.genre}
                                  {trk.audioFileName ? ' · Audio importé' : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#1db954]">
                            {trk.status === 'published' ? 'Publié' : 'Brouillon'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-200">
                            {new Intl.NumberFormat('fr-FR').format(trk.playsCount)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                            {new Intl.NumberFormat('fr-FR').format(trk.likesCount)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-400">
                            {formatDuration(trk.durationSec)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button onClick={() => onPlayTrack(trk)} className="p-1.5 text-zinc-400 hover:text-white cursor-pointer">
                                <Play className="w-4 h-4" />
                              </button>
                              {canDelete && (
                                <button onClick={() => onDeleteTrack(trk.id)} className="p-1.5 text-zinc-500 hover:text-rose-400 cursor-pointer">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'revenue' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white">Revenus réels & Reversements</h2>
                <p className="text-xs text-purple-200/65">
                  Devise active : {paymentConfig.currencyName} ({paymentConfig.currencySymbol}). Tous les montants ci-dessous proviennent uniquement de vos ventes réellement validées et reversements enregistrés.
                </p>
              </div>

              <div className="rounded-2xl border border-[#FFB800]/40 bg-[#FFB800]/10 p-4 text-xs text-amber-100 leading-relaxed">
                Statut de monétisation :{' '}
                <strong className={isArtistMonetized ? 'text-[#1DB954]' : 'text-[#FFB800]'}>
                  {isArtistMonetized
                    ? `Activée (${monetizedTracks.length} titre(s) éligible(s))`
                    : 'En attente de validation administrative'}
                </strong>
                {' · '}Seuil de reversement :{' '}
                <strong className="font-mono">{formatMoney(payoutThreshold, paymentConfig.currencySymbol)}</strong>
                {' · '}Délai estimé : <strong>{payoutDelayLabel}</strong>.
              </div>

              {/* Real balances */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
                  <p className="text-[11px] text-purple-200/60">Solde disponible</p>
                  <p className="text-xl font-extrabold font-mono tabular-nums text-[#1DB954] mt-1">
                    {formatMoney(balances.availableBalance, paymentConfig.currencySymbol)}
                  </p>
                </div>
                <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
                  <p className="text-[11px] text-purple-200/60">Solde en attente</p>
                  <p className="text-xl font-extrabold font-mono tabular-nums text-[#FFB800] mt-1">
                    {formatMoney(balances.pendingBalance, paymentConfig.currencySymbol)}
                  </p>
                </div>
                <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
                  <p className="text-[11px] text-purple-200/60">Reversements payés</p>
                  <p className="text-xl font-extrabold font-mono tabular-nums text-white mt-1">
                    {formatMoney(balances.paidOutTotal, paymentConfig.currencySymbol)}
                  </p>
                </div>
                <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
                  <p className="text-[11px] text-purple-200/60">Frais & commissions</p>
                  <p className="text-xl font-extrabold font-mono tabular-nums text-[#A855F7] mt-1">
                    {formatMoney(
                      balances.totalFees + balances.totalSonoraCommission,
                      paymentConfig.currencySymbol
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-[#0B0716] border border-[#241B40] rounded-xl p-4">
                  <span className="text-purple-200/55 block">Ventes individuelles validées</span>
                  <span className="font-mono font-bold text-white text-base tabular-nums mt-0.5 block">
                    {balances.individualSalesCount} ({formatMoney(balances.individualSalesGross, paymentConfig.currencySymbol)})
                  </span>
                </div>
                <div className="bg-[#0B0716] border border-[#241B40] rounded-xl p-4">
                  <span className="text-purple-200/55 block">Revenus abonnements attribués</span>
                  <span className="font-mono font-bold text-white text-base tabular-nums mt-0.5 block">
                    {formatMoney(balances.subscriptionEarnings, paymentConfig.currencySymbol)}
                  </span>
                </div>
                <div className="bg-[#0B0716] border border-[#241B40] rounded-xl p-4">
                  <span className="text-purple-200/55 block">Total brut des ventes</span>
                  <span className="font-mono font-bold text-[#1DB954] text-base tabular-nums mt-0.5 block">
                    {formatMoney(balances.totalGross, paymentConfig.currencySymbol)}
                  </span>
                </div>
              </div>

              {/* Manual payout request form */}
              {onRequestPayout && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setPayoutError('');
                    setPayoutOk('');
                    if (!isAuthenticated) {
                      onRequireAuth();
                      return;
                    }
                    const amt = Math.round(Number(payoutAmount) || 0);
                    if (amt < payoutThreshold) {
                      setPayoutError(
                        `Le montant minimum pour demander un reversement est de ${formatMoney(payoutThreshold, paymentConfig.currencySymbol)}.`
                      );
                      return;
                    }
                    if (amt > balances.availableBalance) {
                      setPayoutError(
                        `Solde disponible insuffisant (${formatMoney(balances.availableBalance, paymentConfig.currencySymbol)}).`
                      );
                      return;
                    }
                    if (payoutBeneficiary.trim().length < 2 || payoutNumber.trim().length < 4) {
                      setPayoutError('Indiquez le nom complet du bénéficiaire et le numéro de réception.');
                      return;
                    }
                    setPayoutSaving(true);
                    try {
                      await onRequestPayout({
                        operatorName: payoutOperator,
                        beneficiaryName: payoutBeneficiary.trim(),
                        destinationNumber: payoutNumber.trim(),
                        requestedAmount: amt,
                        artistNote: payoutNote.trim() || undefined,
                      });
                      setPayoutAmount('');
                      setPayoutNote('');
                      setPayoutOk('Votre demande de reversement a été transmise à la trésorerie Sonora.');
                    } catch (err) {
                      setPayoutError(err instanceof Error ? err.message : 'Erreur lors de la demande.');
                    } finally {
                      setPayoutSaving(false);
                    }
                  }}
                  className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Banknote className="w-5 h-5 text-[#1DB954]" />
                      Demander un reversement manuel
                    </h3>
                    <span className="text-[11px] text-purple-200/60">
                      Délai estimé : {payoutDelayLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-purple-200/70">Opérateur</span>
                      <select
                        value={payoutOperator}
                        onChange={(e) => setPayoutOperator(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
                      >
                        {activeOps.map((op) => (
                          <option key={op} value={op}>
                            {op}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-purple-200/70">Bénéficiaire *</span>
                      <input
                        value={payoutBeneficiary}
                        onChange={(e) => setPayoutBeneficiary(e.target.value)}
                        placeholder="Nom officiel"
                        className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-purple-200/70">Numéro / Compte *</span>
                      <input
                        value={payoutNumber}
                        onChange={(e) => setPayoutNumber(e.target.value)}
                        placeholder="+225 07..."
                        className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] font-mono text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-purple-200/70">Montant ({paymentConfig.currencySymbol}) *</span>
                      <input
                        type="number"
                        min={payoutThreshold}
                        value={payoutAmount}
                        onChange={(e) => setPayoutAmount(e.target.value)}
                        placeholder={String(payoutThreshold)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] font-mono text-white"
                      />
                    </label>
                  </div>
                  <input
                    value={payoutNote}
                    onChange={(e) => setPayoutNote(e.target.value)}
                    placeholder="Précision facultative pour la trésorerie..."
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-xs text-white"
                  />
                  {payoutError && <p className="text-xs text-rose-400 font-semibold">{payoutError}</p>}
                  {payoutOk && <p className="text-xs text-[#1DB954] font-semibold">{payoutOk}</p>}
                  <button
                    type="submit"
                    disabled={payoutSaving || balances.availableBalance < payoutThreshold}
                    className="px-5 py-2.5 rounded-full bg-[#1DB954] text-black text-xs font-extrabold cursor-pointer disabled:opacity-40"
                  >
                    {payoutSaving ? 'Envoi...' : 'Soumettre la demande de reversement'}
                  </button>
                </form>
              )}

              {/* Sales history */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Historique des ventes validées ({balances.mySales.length})
                </h3>
                {balances.mySales.length === 0 ? (
                  <p className="text-xs text-purple-200/55 bg-[#130E24] border border-[#241B40] rounded-2xl p-5">
                    Aucune vente validée pour votre catalogue pour le moment. Les chiffres s’actualisent uniquement après validation effective des paiements.
                  </p>
                ) : (
                  <div className="bg-[#130E24] border border-[#241B40] rounded-2xl overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[680px]">
                      <thead className="bg-[#0D081C] text-purple-200/55 border-b border-[#241B40]">
                        <tr>
                          <th className="px-4 py-3">Date / Titre</th>
                          <th className="px-4 py-3">Opérateur / Référence</th>
                          <th className="px-4 py-3 text-right">Brut</th>
                          <th className="px-4 py-3 text-right">Part Artiste</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#241B40]">
                        {balances.mySales.map((s) => (
                          <tr key={s.id} className="text-purple-100">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-white">{s.itemTitle}</p>
                              <p className="text-[11px] text-purple-200/50">{formatTsDate(s.createdAt, true)}</p>
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] text-purple-200/70">
                              {s.operatorName || 'Mobile Money'}{s.paymentReference ? ` · ${s.paymentReference}` : ''}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">
                              {formatMoney(s.grossAmount, s.currencySymbol)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-[#1DB954] tabular-nums">
                              {formatMoney(s.artistAmount, s.currencySymbol)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Payout history */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Historique de mes reversements ({balances.myPayouts.length})
                </h3>
                {balances.myPayouts.length === 0 ? (
                  <p className="text-xs text-purple-200/55 bg-[#130E24] border border-[#241B40] rounded-2xl p-5">
                    Aucune demande de reversement effectuée pour le moment.
                  </p>
                ) : (
                  <div className="bg-[#130E24] border border-[#241B40] rounded-2xl divide-y divide-[#241B40]">
                    {balances.myPayouts.map((p) => {
                      const meta = PAYOUT_STATUS_META[p.status] || PAYOUT_STATUS_META.requested;
                      return (
                        <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="space-y-0.5">
                            <p className="font-bold text-white">
                              {formatMoney(p.paidAmount ?? p.requestedAmount, p.currencySymbol)} · {p.operatorName}
                            </p>
                            <p className="text-purple-200/60">
                              {p.beneficiaryName} (<span className="font-mono">{p.destinationNumber}</span>) · {formatTsDate(p.createdAt)}
                            </p>
                            {p.transactionRef && (
                              <p className="text-[#1DB954] font-mono">
                                Référence virement : {p.transactionRef}{p.paidDate ? ` · Payé le ${p.paidDate}` : ''}
                              </p>
                            )}
                            {p.rejectionReason && (
                              <p className="text-rose-300">Motif du refus : {p.rejectionReason}</p>
                            )}
                          </div>
                          <span className={`px-2.5 py-1 rounded-full border font-semibold shrink-0 ${meta.bgClass}`}>
                            {meta.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'comments' && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-white">Commentaires des auditeurs</h2>
              <form
                onSubmit={handleSendComment}
                className="bg-[#121212] border border-zinc-800/80 rounded-xl p-4 flex flex-col sm:flex-row gap-3"
              >
                <select
                  value={commentTrackId}
                  onChange={(e) => setCommentTrackId(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Répondre aux auditeurs..."
                  className="flex-1 px-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  Publier
                </button>
              </form>
              <div className="bg-[#121212] border border-zinc-800/80 rounded-xl divide-y divide-zinc-800/60">
                {comments.map((cmt) => (
                  <div key={cmt.id} className="p-4 space-y-1">
                    <p className="text-sm font-semibold text-white">
                      {cmt.authorName}{' '}
                      <span className="text-xs font-normal text-zinc-500">· {cmt.trackTitle}</span>
                    </p>
                    <p className="text-sm text-zinc-300">{cmt.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
