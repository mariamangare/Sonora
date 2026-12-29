import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  BarChart3,
  Bell,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Crown,
  Download,
  Globe,
  Headphones,
  Heart,
  HelpCircle,
  Info,
  Library,
  ListMusic,
  LogOut,
  MapPin,
  MessageSquare,
  Music2,
  Palette,
  Save,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trophy,
  User,
  Wifi,
} from 'lucide-react';
import {
  AccountType,
  ArtistMessagingSettings,
  CreatorTrophyAward,
  UserProfile,
} from '../types';
import { compressImageToDataUrl } from '../utils/mediaStorage';
import { PWAInstallButton } from './PWAInstallButton';

type SettingsTab = 'profile' | 'audio' | 'prefs' | 'account';

interface SettingsViewProps {
  userProfile: UserProfile | null;
  isAdmin?: boolean;
  likedCount?: number;
  playlistsCount?: number;
  publishedCount?: number;
  downloadedCount?: number;
  myTrophies?: CreatorTrophyAward[];
  artistMessagingSettings?: ArtistMessagingSettings | null;
  onSaveArtistMessagingSettings?: (
    acceptFrom: ArtistMessagingSettings['acceptFrom'],
    autoReply: string
  ) => Promise<void>;
  onUpdateProfilePhoto?: (photoDataUrl: string) => Promise<void>;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenStudio?: () => void;
  onOpenLibrary?: () => void;
  onOpenSubscriptions?: () => void;
  onOpenMessages?: () => void;
  onOpenAdmin?: () => void;
  onOpenDesignSystem?: () => void;
  onUpdatePrefs: (patch: Partial<UserProfile>) => Promise<void>;
  onNotify: (msg: string) => void;
}

const ACCOUNT_TYPES: { id: AccountType; label: string; desc: string }[] = [
  { id: 'listener', label: 'Auditeur', desc: 'Écoute, favoris et playlists' },
  { id: 'artist', label: 'Artiste', desc: 'Publication et audience' },
  { id: 'producer', label: 'Producteur', desc: 'Beats, collaborations et crédits' },
  { id: 'composer_rights', label: 'Compositeur / Ayant droit', desc: 'Gestion des œuvres et droits' },
];

const AGE_GROUPS = ['13-17 ans', '18-24 ans', '25-34 ans', '35-44 ans', '45+ ans'];

const AUDIO_QUALITY_OPTIONS = [
  {
    id: 'Standard',
    label: 'Standard',
    bitrate: '96 kbps',
    desc: 'Idéal pour économiser les données mobiles.',
  },
  {
    id: 'Haute qualité',
    label: 'Haute qualité',
    bitrate: '160 kbps',
    desc: 'Équilibre parfait entre netteté et fluidité.',
  },
  {
    id: 'Lossless HD',
    label: 'Lossless HD',
    bitrate: '320 kbps+',
    desc: 'Son cristallin proche de l’enregistrement original.',
  },
  {
    id: 'Master Studio',
    label: 'Master Studio',
    bitrate: 'Hi-Res 24-bit',
    desc: 'Détails maximum pour casque et écoute studio.',
  },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  userProfile,
  isAdmin = false,
  likedCount = 0,
  playlistsCount = 0,
  publishedCount = 0,
  downloadedCount = 0,
  myTrophies = [],
  artistMessagingSettings = null,
  onSaveArtistMessagingSettings,
  onUpdateProfilePhoto,
  onOpenAuth,
  onSignOut,
  onOpenStudio,
  onOpenLibrary,
  onOpenSubscriptions,
  onOpenMessages,
  onOpenAdmin,
  onOpenDesignSystem,
  onUpdatePrefs,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [accountType, setAccountType] = useState<AccountType>(
    userProfile?.accountType || (userProfile?.role === 'artist' ? 'artist' : 'listener')
  );
  const [artistBio, setArtistBio] = useState(userProfile?.artistBio || '');
  const [publicInfo, setPublicInfo] = useState(userProfile?.publicInfo || '');
  const [country, setCountry] = useState(userProfile?.country || '');
  const [city, setCity] = useState(userProfile?.city || '');
  const [ageGroup, setAgeGroup] = useState(userProfile?.ageGroup || '');
  const [notifications, setNotifications] = useState(userProfile?.notificationsEnabled ?? true);
  const [dataSaver, setDataSaver] = useState(userProfile?.dataSaver ?? false);
  const [audioQuality, setAudioQuality] = useState(userProfile?.audioQualityPref || 'Haute qualité');
  const [language, setLanguage] = useState(userProfile?.language || 'Français');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [infoModal, setInfoModal] = useState<'about' | 'help' | 'terms' | null>(null);
  const [msgAcceptFrom, setMsgAcceptFrom] = useState<ArtistMessagingSettings['acceptFrom']>(
    artistMessagingSettings?.acceptFrom || 'everyone'
  );
  const [msgAutoReply, setMsgAutoReply] = useState(artistMessagingSettings?.autoReply || '');
  const [savingMsgPrefs, setSavingMsgPrefs] = useState(false);

  useEffect(() => {
    setDisplayName(userProfile?.displayName || '');
    setAccountType(
      userProfile?.accountType || (userProfile?.role === 'artist' ? 'artist' : 'listener')
    );
    setArtistBio(userProfile?.artistBio || '');
    setPublicInfo(userProfile?.publicInfo || '');
    setCountry(userProfile?.country || '');
    setCity(userProfile?.city || '');
    setAgeGroup(userProfile?.ageGroup || '');
    setNotifications(userProfile?.notificationsEnabled ?? true);
    setDataSaver(userProfile?.dataSaver ?? false);
    setAudioQuality(userProfile?.audioQualityPref || 'Haute qualité');
    setLanguage(userProfile?.language || 'Français');
  }, [userProfile]);

  useEffect(() => {
    setMsgAcceptFrom(artistMessagingSettings?.acceptFrom || 'everyone');
    setMsgAutoReply(artistMessagingSettings?.autoReply || '');
  }, [artistMessagingSettings]);

  const photoUpdatedMs = (() => {
    const raw = userProfile?.photoUpdatedAt;
    if (!raw) return 0;
    if (typeof raw === 'object' && raw && 'toMillis' in raw) {
      return (raw as { toMillis: () => number }).toMillis();
    }
    if (typeof raw === 'string') {
      const parsed = Date.parse(raw);
      return Number.isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  })();

  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const remainingPhotoLockMs = !isAdmin && photoUpdatedMs > 0
    ? Math.max(0, photoUpdatedMs + SEVEN_DAYS_MS - Date.now())
    : 0;
  const isPhotoLocked = remainingPhotoLockMs > 0;
  const remainingDays = Math.ceil(remainingPhotoLockMs / (24 * 60 * 60 * 1000));
  const currentAvatarUrl = userProfile?.photoDataUrl || userProfile?.photoURL || '';

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!userProfile) {
      onOpenAuth();
      return;
    }
    if (isPhotoLocked) {
      onNotify(
        `Vous pourrez changer votre photo de profil à nouveau dans ${remainingDays} jour${remainingDays > 1 ? 's' : ''}.`
      );
      return;
    }
    if (!onUpdateProfilePhoto) {
      onNotify('La mise à jour de photo est temporairement indisponible.');
      return;
    }
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(file, 420, 0.78);
      if (compressed.length > 215000) {
        throw new Error('Image trop lourde après compression. Essayez une photo plus légère.');
      }
      await onUpdateProfilePhoto(compressed);
      onNotify(
        isAdmin
          ? 'Photo de profil mise à jour.'
          : 'Photo de profil mise à jour ! Prochain changement possible dans 7 jours.'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Impossible de mettre à jour votre photo de profil.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveMsgPrivacy = async () => {
    if (!onSaveArtistMessagingSettings) return;
    setSavingMsgPrefs(true);
    try {
      await onSaveArtistMessagingSettings(msgAcceptFrom, msgAutoReply.trim().slice(0, 300));
      onNotify('Préférences de messagerie enregistrées.');
    } finally {
      setSavingMsgPrefs(false);
    }
  };

  const handleDetectLocation = () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const parts = tz.split('/');
      if (parts.length >= 2) {
        const inferredCity = parts[parts.length - 1].replace(/_/g, ' ');
        setCity(inferredCity);
        if (!country) {
          const regionMap: Record<string, string> = {
            Abidjan: 'Côte d’Ivoire',
            Dakar: 'Sénégal',
            Paris: 'France',
            Kinshasa: 'RD Congo',
            Douala: 'Cameroun',
            Bamako: 'Mali',
            Conakry: 'Guinée',
            Lagos: 'Nigeria',
            Montreal: 'Canada',
            Toronto: 'Canada',
          };
          setCountry(regionMap[inferredCity] || parts[0]);
        }
        onNotify(`Zone détectée depuis votre appareil : ${inferredCity}`);
      } else {
        onNotify('Impossible de détecter automatiquement, saisissez votre ville.');
      }
    } catch {
      onNotify('Saisissez votre pays et ville manuellement.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onOpenAuth();
      return;
    }
    setSaving(true);
    try {
      await onUpdatePrefs({
        displayName: displayName.trim() || userProfile.displayName,
        accountType: accountType === 'admin' ? undefined : accountType,
        artistBio: artistBio.trim(),
        publicInfo: publicInfo.trim(),
        country: country.trim(),
        city: city.trim(),
        ageGroup,
        notificationsEnabled: notifications,
        dataSaver,
        audioQualityPref: audioQuality,
        language,
      });
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2600);
      onNotify('Votre profil et vos paramètres ont été enregistrés.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNotif = async () => {
    const next = !notifications;
    setNotifications(next);
    if (userProfile) {
      await onUpdatePrefs({ notificationsEnabled: next });
      onNotify(next ? 'Notifications activées.' : 'Notifications mises en pause.');
    }
  };

  const handleToggleDataSaver = async () => {
    const next = !dataSaver;
    setDataSaver(next);
    if (userProfile) {
      await onUpdatePrefs({ dataSaver: next });
      onNotify(next ? 'Économie de données activée.' : 'Économie de données désactivée.');
    }
  };

  const initials = (userProfile?.displayName || 'S')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const accountLabel =
    ACCOUNT_TYPES.find((t) => t.id === (userProfile?.accountType || accountType))?.label ||
    'Membre Sonora';

  const planBadgeText = userProfile?.subscriptionStatus === 'active'
    ? userProfile.activePlanName || 'Premium Actif'
    : 'Découverte Libre';

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 pb-24 pt-2 space-y-6">
      {/* Spotify-inspired Welcoming Profile Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#2C2050] bg-gradient-to-br from-[#1f4d36] via-[#1b1636] to-[#0E0A1B] p-6 md:p-8 shadow-2xl">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#1DB954]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#8B2DF5]/20 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row items-center sm:items-end gap-6">
          {/* Circular Spotify Profile Avatar with Upload & 7-Day Cooldown */}
          <div className="relative shrink-0">
            {currentAvatarUrl ? (
              <img
                src={currentAvatarUrl}
                alt={userProfile?.displayName || 'Profil'}
                className="w-28 h-28 md:w-36 md:h-36 rounded-full object-cover shadow-2xl ring-4 ring-white/10"
              />
            ) : (
              <div className="w-28 h-28 md:w-36 md:h-36 rounded-full bg-gradient-to-br from-[#1DB954] via-[#14b8a6] to-[#8B2DF5] flex items-center justify-center shadow-2xl ring-4 ring-white/10">
                <span className="text-4xl md:text-5xl font-black text-white tracking-tight">
                  {userProfile ? initials : <User className="w-14 h-14 text-white" />}
                </span>
              </div>
            )}
            {userProfile && (
              <label
                title={
                  isPhotoLocked
                    ? `Disponible dans ${remainingDays} jour${remainingDays > 1 ? 's' : ''}`
                    : 'Changer ma photo de profil'
                }
                className={`absolute bottom-1 left-1 w-9 h-9 rounded-full flex items-center justify-center ring-2 ring-[#0B0816] transition-transform ${
                  isPhotoLocked || uploadingPhoto
                    ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed'
                    : 'bg-[#1DB954] hover:bg-[#1ed760] text-black cursor-pointer hover:scale-105'
                }`}
              >
                {isPhotoLocked ? <Clock className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isPhotoLocked || uploadingPhoto}
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            )}
            {userProfile?.artistVerified && (
              <span
                title="Profil vérifié"
                className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#0B0816] flex items-center justify-center ring-2 ring-[#1DB954]"
              >
                <BadgeCheck className="w-5 h-5 text-[#1DB954]" />
              </span>
            )}
          </div>

          {/* Greeting & Identity */}
          <div className="flex-1 text-center sm:text-left min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-bold uppercase tracking-widest text-emerald-200/90">
              <span>{userProfile ? 'Mon profil Sonora' : 'Bienvenue sur Sonora'}</span>
              {userProfile && (
                <>
                  <span className="text-white/30">•</span>
                  <span className="text-purple-100/80">{accountLabel}</span>
                </>
              )}
            </div>

            <h1 className="text-3xl md:text-5xl font-display font-black text-white tracking-tight truncate">
              {userProfile ? userProfile.displayName : 'Invité Sonora'}
            </h1>

            <p className="text-sm text-zinc-200/85 max-w-xl">
              {userProfile
                ? userProfile.artistBio ||
                  `Heureux de vous retrouver ! Personnalisez votre espace, votre qualité d’écoute et vos préférences.`
                : 'Connectez-vous pour retrouver vos favoris, vos playlists, vos téléchargements et personnaliser votre expérience.'}
            </p>

            {/* Quick Spotify-style stats row */}
            {userProfile && (
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 pt-1 text-xs font-semibold text-zinc-200/90">
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-[#1DB954]" />
                  {likedCount} favori{likedCount > 1 ? 's' : ''}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ListMusic className="w-3.5 h-3.5 text-purple-300" />
                  {playlistsCount} playlist{playlistsCount > 1 ? 's' : ''}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5 text-sky-300" />
                  {publishedCount} titre{publishedCount > 1 ? 's' : ''}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5 text-emerald-300" />
                  {downloadedCount} hors ligne
                </span>
                {(city || country) && (
                  <span className="inline-flex items-center gap-1 text-zinc-300/80">
                    <MapPin className="w-3.5 h-3.5" />
                    {[city, country].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Action pills */}
        <div className="relative mt-6 pt-5 border-t-2 border-white/15 flex flex-wrap items-center justify-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            {userProfile ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="btn-spotify"
                >
                  <Sparkles className="w-4 h-4" />
                  Modifier mon profil
                </button>
                {onOpenStudio && (
                  <button
                    type="button"
                    onClick={onOpenStudio}
                    className="btn-studio"
                  >
                    <BarChart3 className="w-4 h-4 text-[#A855F7]" />
                    Studio Artiste
                  </button>
                )}
                {onOpenLibrary && (
                  <button
                    type="button"
                    onClick={onOpenLibrary}
                    className="btn-studio"
                  >
                    <Library className="w-4 h-4 text-sky-300" />
                    Ma bibliothèque
                  </button>
                )}
                {onOpenSubscriptions && (
                  <button
                    type="button"
                    onClick={onOpenSubscriptions}
                    className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-5 py-2.5 rounded-full bg-[#FFB800]/20 hover:bg-[#FFB800]/30 border-2 border-[#FFB800]/60 text-[#ffe082] text-sm font-black cursor-pointer transition-all whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(255,184,0,0.2)]"
                  >
                    <Crown className="w-4 h-4" />
                    {planBadgeText}
                  </button>
                )}
                {/* STRICTLY HIDDEN from regular users */}
                {isAdmin && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-5 py-2.5 rounded-full bg-emerald-500/25 hover:bg-emerald-500/35 border-2 border-emerald-400/70 text-emerald-100 text-sm font-black cursor-pointer transition-all whitespace-nowrap shrink-0 shadow-[0_6px_20px_rgba(16,185,129,0.25)]"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Administration
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-sm font-extrabold cursor-pointer"
              >
                Se connecter / Créer un compte
              </button>
            )}
          </div>

          {userProfile && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/30 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 text-zinc-200 hover:text-rose-200 text-xs font-semibold cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Déconnexion
            </button>
          )}
        </div>
      </section>

      {/* Trophées & Distinctions reçus automatiquement */}
      {userProfile && myTrophies.length > 0 && (
        <section className="rounded-3xl border border-[#FFB800]/35 bg-gradient-to-br from-[#23193E] via-[#130E24] to-[#1D1609] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#FFB800]" />
              Mes trophées & distinctions ({myTrophies.length})
            </h2>
            <span className="text-[10px] font-semibold text-amber-200/80 uppercase tracking-wider">
              Attribués sur votre profil
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {myTrophies.map((aw) => (
              <div
                key={aw.id}
                className="rounded-2xl border border-[#FFB800]/25 bg-black/35 p-3 flex items-center gap-3"
              >
                {aw.catalogCardDataUrl || aw.customImageDataUrl ? (
                  <img
                    src={aw.catalogCardDataUrl || aw.customImageDataUrl}
                    alt={aw.trophyName}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#FFB800]/40"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-[#FFB800]/15 border border-[#FFB800]/40 flex items-center justify-center shrink-0">
                    <Trophy className="w-6 h-6 text-[#FFB800]" />
                  </div>
                )}
                <div className="min-w-0 space-y-1 flex-1">
                  <p className="text-xs font-extrabold text-white truncate">{aw.trophyName}</p>
                  <p className="text-[10px] text-amber-200/90 truncate">{aw.category}</p>
                  <p className="text-[10px] text-zinc-400 line-clamp-2">{aw.reason}</p>
                  {aw.sponsorName && (
                    <div className="flex items-center gap-1.5 pt-0.5 text-[10px] text-purple-200/90">
                      {aw.sponsorLogoDataUrl && (
                        <img
                          src={aw.sponsorLogoDataUrl}
                          alt={aw.sponsorName}
                          className="w-4 h-4 rounded object-cover"
                        />
                      )}
                      <span className="truncate">Sponsor : {aw.sponsorName}</span>
                    </div>
                  )}
                  {aw.deliveryStatus === 'verified' && (
                    <p className="text-[10px] text-emerald-300 font-semibold inline-flex items-center gap-1">
                      <Check className="w-3 h-3" /> Réception vérifiée
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Clean Spotify-style Settings Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'profile', label: 'Mon profil', icon: User },
            { id: 'audio', label: 'Audio & lecture', icon: Headphones },
            { id: 'prefs', label: 'Notifications & langue', icon: Settings },
            { id: 'account', label: 'Compte & aide', icon: Shield },
          ] as { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                active
                  ? 'bg-white text-black shadow-lg'
                  : 'bg-[#151026] border border-[#281E47] text-zinc-300 hover:text-white hover:bg-[#1E1638]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-black' : 'text-[#1DB954]'}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFIL */}
      {activeTab === 'profile' && (
        <section className="space-y-4">
          {!userProfile ? (
            <div className="rounded-3xl bg-[#130E24] border border-[#241B40] p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#1DB954]/15 border border-[#1DB954]/30 flex items-center justify-center mx-auto">
                <User className="w-8 h-8 text-[#1DB954]" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-extrabold text-white">Créez votre profil Sonora</h2>
                <p className="text-sm text-zinc-400 max-w-md mx-auto">
                  Personnalisez votre nom, votre biographie musicale, votre ville et retrouvez vos
                  réglages sur tous vos appareils.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-6 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-sm font-extrabold cursor-pointer"
              >
                Se connecter maintenant
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-3xl bg-[#130E24] border border-[#241B40] p-6 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-white">Informations du profil</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Visible sur votre espace Sonora et dans vos échanges musicaux.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E1638] hover:bg-[#2A204C] border border-[#322658] text-xs font-semibold text-purple-200 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#1DB954]" />
                  Détecter ma ville
                </button>
              </div>

              {/* Dedicated Profile Photo Upload & 7-Day Cooldown Card */}
              <div className="rounded-2xl bg-[#0B0816] border border-[#2C2050] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {currentAvatarUrl ? (
                    <img
                      src={currentAvatarUrl}
                      alt={userProfile.displayName}
                      className="w-12 h-12 rounded-full object-cover border border-white/15 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#1DB954]/20 border border-[#1DB954]/40 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-[#1DB954]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Photo de profil</p>
                    <p className="text-[11px] text-zinc-400">
                      {isPhotoLocked
                        ? `Modification verrouillée : prochain changement dans ${remainingDays} jour${remainingDays > 1 ? 's' : ''} (règle des 7 jours).`
                        : isAdmin
                          ? 'Vous pouvez mettre à jour votre photo à tout moment.'
                          : 'Après un changement, votre photo reste verrouillée pendant 7 jours.'}
                    </p>
                  </div>
                </div>
                <label
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                    isPhotoLocked || uploadingPhoto
                      ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      : 'bg-[#1DB954] hover:bg-[#1ed760] text-black cursor-pointer'
                  }`}
                >
                  {isPhotoLocked ? <Clock className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                  {uploadingPhoto
                    ? 'Importation…'
                    : isPhotoLocked
                      ? `Disponible dans ${remainingDays}j`
                      : 'Changer la photo'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isPhotoLocked || uploadingPhoto}
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Nom affiché
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Votre nom ou nom de scène"
                    className="w-full rounded-xl bg-[#0B0816] border border-[#2C2050] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Adresse e-mail
                  </label>
                  <input
                    value={userProfile.email}
                    disabled
                    className="w-full rounded-xl bg-[#0B0816]/60 border border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-400 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Pays</label>
                  <input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Ex: Côte d’Ivoire, Sénégal, Mali, France..."
                    className="w-full rounded-xl bg-[#0B0816] border border-[#2C2050] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Ville</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: Abidjan, Dakar, Bamako, Paris..."
                    className="w-full rounded-xl bg-[#0B0816] border border-[#2C2050] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Tranche d’âge
                  </label>
                  <select
                    value={ageGroup}
                    onChange={(e) => setAgeGroup(e.target.value)}
                    className="w-full rounded-xl bg-[#0B0816] border border-[#2C2050] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  >
                    <option value="">Non renseigné</option>
                    {AGE_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Contact public / réseaux
                  </label>
                  <input
                    value={publicInfo}
                    onChange={(e) => setPublicInfo(e.target.value)}
                    placeholder="Ex: @monartiste · booking@label.com"
                    className="w-full rounded-xl bg-[#0B0816] border border-[#2C2050] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </div>
              </div>

              {/* Account type visual cards */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-300">
                  Votre activité principale sur Sonora
                </label>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {ACCOUNT_TYPES.map((t) => {
                    const selected = (accountType === 'admin' ? 'artist' : accountType) === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAccountType(t.id)}
                        className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                            : 'bg-[#0B0816] border-[#2C2050] text-zinc-300 hover:border-purple-400/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{t.label}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#1DB954]" />}
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1">{t.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Biographie publique
                </label>
                <textarea
                  rows={3}
                  value={artistBio}
                  onChange={(e) => setArtistBio(e.target.value)}
                  placeholder="Parlez de votre passion musicale, de votre style, de vos projets ou collaborations…"
                  className="w-full rounded-xl bg-[#0B0816] border border-[#2C2050] px-3.5 py-2.5 text-sm text-white resize-none focus:outline-none focus:border-[#1DB954]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#241B40]">
                <span className="text-xs text-zinc-400">
                  {savedFlag
                    ? 'Toutes vos modifications sont sauvegardées.'
                    : 'Vos données restent synchronisées sur votre compte Sonora.'}
                </span>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {savedFlag ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {saving ? 'Enregistrement…' : savedFlag ? 'Enregistré !' : 'Enregistrer le profil'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* TAB 2: AUDIO & LECTURE */}
      {activeTab === 'audio' && (
        <section className="space-y-4">
          <div className="rounded-3xl bg-[#130E24] border border-[#241B40] p-6 space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Sliders className="w-5 h-5 text-[#1DB954]" />
                Qualité d’écoute audio
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Choisissez la fidélité sonore adaptée à votre connexion et à vos écouteurs.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {AUDIO_QUALITY_OPTIONS.map((opt) => {
                const selected = audioQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={async () => {
                      setAudioQuality(opt.id);
                      if (userProfile) {
                        await onUpdatePrefs({ audioQualityPref: opt.id });
                        onNotify(`Qualité réglée sur : ${opt.label}`);
                      }
                    }}
                    className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#1DB954]/15 border-[#1DB954]'
                        : 'bg-[#0B0816] border-[#2C2050] hover:border-purple-400/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white">{opt.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          selected
                            ? 'bg-[#1DB954] text-black'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {opt.bitrate}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-[#0B0816] border border-[#2C2050] p-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Wifi className="w-4 h-4 text-[#1DB954]" />
                  Mode économie de données
                </div>
                <p className="text-xs text-zinc-400">
                  Réduit la consommation mobile en adaptant le chargement audio et visuel.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleDataSaver}
                aria-label="Mode économie de données"
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                  dataSaver ? 'bg-[#1DB954]' : 'bg-[#2A2048]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    dataSaver ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="rounded-2xl bg-[#0B0816] border border-[#2C2050] p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1DB954]/15 flex items-center justify-center shrink-0">
                  <Download className="w-5 h-5 text-[#1DB954]" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">Titres hors ligne dans Sonora</div>
                  <p className="text-xs text-zinc-400">
                    {downloadedCount} titre{downloadedCount > 1 ? 's' : ''} enregistré
                    {downloadedCount > 1 ? 's' : ''} pour une écoute sans connexion.
                  </p>
                </div>
              </div>
              {onOpenLibrary && (
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="px-3.5 py-2 rounded-full bg-[#1E1638] hover:bg-[#2B204A] text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
                >
                  Voir
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: NOTIFICATIONS & LANGUE */}
      {activeTab === 'prefs' && (
        <section className="rounded-3xl bg-[#130E24] border border-[#241B40] divide-y divide-[#241B40] overflow-hidden">
          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Bell className="w-5 h-5 text-[#1DB954] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Notifications & alertes</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Recevez les nouveautés de vos artistes suivis, messages et classements.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleNotif}
              aria-label="Activer les notifications"
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                notifications ? 'bg-[#1DB954]' : 'bg-[#2A2048]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  notifications ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Globe className="w-5 h-5 text-[#A855F7] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Langue de la plateforme</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Choisissez la langue d’affichage principale de votre application.
                </p>
              </div>
            </div>
            <select
              value={language}
              onChange={async (e) => {
                setLanguage(e.target.value);
                if (userProfile) {
                  await onUpdatePrefs({ language: e.target.value });
                  onNotify(`Langue enregistrée : ${e.target.value}`);
                }
              }}
              className="bg-[#0B0816] border border-[#2C2050] rounded-xl px-3.5 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#1DB954]"
            >
              <option value="Français">Français</option>
              <option value="English">English</option>
            </select>
          </div>

          {userProfile && onSaveArtistMessagingSettings && (
            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-[#1DB954] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Confidentialité de ma messagerie</p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Choisissez qui peut vous envoyer un message privé et configurez une réponse automatique optionnelle.
                  </p>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'everyone', label: 'Tout le monde', desc: 'Tous les membres connectés' },
                    { id: 'followers', label: 'Mes abonnés', desc: 'Uniquement ceux qui vous suivent' },
                    { id: 'none', label: 'Personne', desc: 'Messages privés désactivés' },
                  ] as { id: ArtistMessagingSettings['acceptFrom']; label: string; desc: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMsgAcceptFrom(opt.id)}
                    className={`text-left rounded-2xl p-3 border cursor-pointer transition-all ${
                      msgAcceptFrom === opt.id
                        ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                        : 'bg-[#0B0816] border-[#2C2050] text-zinc-300 hover:border-purple-400/50'
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.label}</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Réponse automatique (optionnel)
                </label>
                <input
                  value={msgAutoReply}
                  onChange={(e) => setMsgAutoReply(e.target.value)}
                  maxLength={300}
                  placeholder="Ex. Merci pour votre message ! Mon équipe vous répondra bientôt."
                  className="w-full bg-[#0B0816] border border-[#2C2050] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#1DB954]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingMsgPrefs}
                  onClick={handleSaveMsgPrivacy}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingMsgPrefs ? 'Enregistrement…' : 'Enregistrer ma messagerie'}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: COMPTE & AIDE */}
      {activeTab === 'account' && (
        <section className="space-y-4">
          {userProfile && (
            <div className="rounded-3xl bg-gradient-to-r from-[#1A1333] to-[#132920] border border-[#2C2050] p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FFB800]">
                  <Crown className="w-3.5 h-3.5" />
                  Votre formule actuelle
                </div>
                <p className="text-xl font-extrabold text-white">{planBadgeText}</p>
                <p className="text-xs text-zinc-300">
                  {userProfile.email} · {accountLabel}
                </p>
              </div>
              {onOpenSubscriptions && (
                <button
                  type="button"
                  onClick={onOpenSubscriptions}
                  className="px-5 py-2.5 rounded-full bg-[#FFB800] hover:bg-amber-300 text-black text-xs font-extrabold cursor-pointer"
                >
                  Gérer mon offre
                </button>
              )}
            </div>
          )}

          <div className="rounded-3xl bg-[#130E24] border border-[#1DB954]/35 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-extrabold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-[#1DB954]" />
                Télécharger & installer l’application Sonora
              </p>
              <p className="text-xs text-zinc-400">
                Installez Sonora sur votre téléphone Android, iPhone/iPad ou ordinateur pour un accès direct et une écoute hors connexion.
              </p>
            </div>
            <PWAInstallButton />
          </div>

          <div className="rounded-3xl bg-[#130E24] border border-[#241B40] divide-y divide-[#241B40] overflow-hidden">
            {onOpenMessages && (
              <button
                type="button"
                onClick={onOpenMessages}
                className="w-full px-5 py-4 flex items-center justify-between text-sm text-white hover:bg-[#1E1638] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 font-medium">
                  <MessageSquare className="w-4 h-4 text-[#1DB954]" />
                  Contacter le support Sonora
                </span>
                <ChevronRight className="w-4 h-4 text-zinc-400" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setInfoModal('about')}
              className="w-full px-5 py-4 flex items-center justify-between text-sm text-white hover:bg-[#1E1638] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 font-medium">
                <Info className="w-4 h-4 text-purple-300" />
                À propos de Sonora
              </span>
              <ChevronRight className="w-4 h-4 text-zinc-400" />
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('help')}
              className="w-full px-5 py-4 flex items-center justify-between text-sm text-white hover:bg-[#1E1638] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 font-medium">
                <HelpCircle className="w-4 h-4 text-sky-300" />
                Aide & Assistance
              </span>
              <ChevronRight className="w-4 h-4 text-zinc-400" />
            </button>
            {onOpenDesignSystem && (
              <button
                type="button"
                onClick={onOpenDesignSystem}
                className="w-full px-5 py-4 flex items-center justify-between text-sm text-white hover:bg-[#1E1638] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 font-medium">
                  <Palette className="w-4 h-4 text-[#A855F7]" />
                  Charte visuelle Sonora
                </span>
                <ChevronRight className="w-4 h-4 text-zinc-400" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setInfoModal('terms')}
              className="w-full px-5 py-4 flex items-center justify-between text-sm text-white hover:bg-[#1E1638] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 font-medium">
                <Shield className="w-4 h-4 text-zinc-300" />
                Confidentialité & Conditions
              </span>
              <ChevronRight className="w-4 h-4 text-zinc-400" />
            </button>
          </div>

          {userProfile && (
            <button
              type="button"
              onClick={onSignOut}
              className="w-full px-4 py-3.5 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Se déconnecter de Sonora
            </button>
          )}
        </section>
      )}

      {/* Info Modal */}
      {infoModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#130E24] border border-[#2C2050] p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-white">
              {infoModal === 'about'
                ? 'À propos de Sonora'
                : infoModal === 'help'
                  ? 'Aide & Assistance'
                  : 'Confidentialité & Conditions'}
            </h3>
            <p className="text-sm text-zinc-200/85 leading-relaxed">
              {infoModal === 'about' &&
                'Sonora est une plateforme sociale de streaming musical avec Studio Artiste, classements IA transparents et offres Premium & Boost optionnelles.'}
              {infoModal === 'help' &&
                'Besoin d’aide pour un compte artiste, un paiement ou une demande ? Rendez-vous dans l’onglet Messagerie pour échanger directement avec l’équipe Sonora.'}
              {infoModal === 'terms' &&
                'Les téléchargements hors ligne restent strictement internes à l’application Sonora. La certification artiste et la monétisation sont vérifiées manuellement par l’équipe Sonora : les statistiques d’écoutes seules ne garantissent aucun paiement automatique.'}
            </p>
            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black font-extrabold text-xs cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
