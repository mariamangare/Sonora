import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CheckSquare,
  Disc3,
  FileText,
  Film,
  ImagePlus,
  Music,
  Play,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  MusicStyle,
  ReleaseType,
  SynthPreset,
  Track,
  TrackCredits,
  TrackShortVideo,
  UserProfile,
} from '../types';
import {
  compressImageToDataUrl,
  extractVideoPosterAndDuration,
  formatMoney,
  getAudioDurationFromFile,
  saveLocalAudioBlob,
  saveLocalVideoBlob,
} from '../utils/mediaStorage';

type PublishStepId = 'release' | 'media' | 'credits' | 'rights' | 'review';

const STEPS: Array<{
  id: PublishStepId;
  num: number;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'release', num: 1, label: 'Sortie & Audio', desc: 'Type, fichier audio & infos', icon: Music },
  { id: 'media', num: 2, label: 'Pochette & Médias', desc: 'Couverture, photos & teasers', icon: ImagePlus },
  { id: 'credits', num: 3, label: 'Crédits & Paroles', desc: 'Auteurs, ISRC & texte', icon: FileText },
  { id: 'rights', num: 4, label: 'Vente & Droits', desc: 'Tarif optionnel & licence', icon: ShieldCheck },
  { id: 'review', num: 5, label: 'Vérifier & Publier', desc: 'Contrôle final avant envoi', icon: CheckCircle2 },
];

const THEME_GRADIENTS: Record<string, string> = {
  violet: 'from-[#6D28D9] via-[#4C1D95] to-[#1E1B4B]',
  emerald: 'from-[#1DB954] via-[#047857] to-[#064E3B]',
  amber: 'from-[#F59E0B] via-[#B45309] to-[#451A03]',
  teal: 'from-[#14B8A6] via-[#0F766E] to-[#134E4A]',
  indigo: 'from-[#6366F1] via-[#3730A3] to-[#1E1B4B]',
  bronze: 'from-[#D97706] via-[#78350F] to-[#1C1917]',
};

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.round(sec || 0));
  return `${Math.floor(safe / 60)}:${(safe % 60).toString().padStart(2, '0')}`;
}

interface ArtistPublishViewProps {
  tracks: Track[];
  currentUid?: string;
  isAuthenticated: boolean;
  isAdmin: boolean;
  defaultArtistName: string;
  allUsers?: UserProfile[];
  musicStyles: MusicStyle[];
  currencySymbol?: string;
  minTrackPrice?: number;
  maxTrackPrice?: number;
  requireCertifiedForSale?: boolean;
  isCertifiedArtist?: boolean;
  uploadsUsed: number;
  uploadsLimit: number;
  onPublish: (payload: {
    title: string;
    artistName: string;
    album: string;
    releaseType: ReleaseType;
    price?: number;
    forSale?: boolean;
    credits?: TrackCredits;
    galleryImages?: string[];
    shortVideos?: TrackShortVideo[];
    rightsDeclared: boolean;
    genre: string;
    durationSec: number;
    synthPreset: SynthPreset;
    coverTheme: string;
    coverPreview?: string;
    localAudioKey?: string;
    audioFileName?: string;
    lyrics?: string;
    status: 'published' | 'draft';
  }) => Promise<void>;
  onPlayTrack: (track: Track) => void;
  onDeleteTrack: (trackId: string) => Promise<void>;
  onOpenStudio: () => void;
  onOpenAdmin?: () => void;
  onOpenVerification?: () => void;
  onOpenSubscriptions?: () => void;
  onRequireAuth: () => void;
}

export const ArtistPublishView: React.FC<ArtistPublishViewProps> = ({
  tracks,
  currentUid,
  isAuthenticated,
  isAdmin,
  defaultArtistName,
  allUsers = [],
  musicStyles,
  currencySymbol = 'FCFA',
  minTrackPrice = 0,
  maxTrackPrice = 100000,
  requireCertifiedForSale = false,
  isCertifiedArtist = false,
  uploadsUsed,
  uploadsLimit,
  onPublish,
  onPlayTrack,
  onDeleteTrack,
  onOpenStudio,
  onOpenAdmin,
  onOpenVerification,
  onOpenSubscriptions,
  onRequireAuth,
}) => {
  const [step, setStep] = useState<PublishStepId>('release');
  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState(defaultArtistName);
  const [releaseType, setReleaseType] = useState<ReleaseType>('single');
  const [album, setAlbum] = useState('Single');
  const [genre, setGenre] = useState(musicStyles[0]?.name || 'Afrobeats');
  const [durationSec, setDurationSec] = useState(195);
  const [synthPreset, setSynthPreset] = useState<SynthPreset>('afrobeats');
  const [coverTheme, setCoverTheme] = useState('emerald');
  const [coverPreview, setCoverPreview] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [shortVideos, setShortVideos] = useState<TrackShortVideo[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [forSale, setForSale] = useState(false);
  const [price, setPrice] = useState('500');
  const [producer, setProducer] = useState('');
  const [composer, setComposer] = useState('');
  const [lyricist, setLyricist] = useState('');
  const [rightsHolder, setRightsHolder] = useState('');
  const [label, setLabel] = useState('');
  const [isrc, setIsrc] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [rightsDeclared, setRightsDeclared] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!artistName && defaultArtistName) {
      setArtistName(defaultArtistName);
    }
  }, [defaultArtistName, artistName]);

  useEffect(() => {
    if (!audioFile) {
      setAudioPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(audioFile);
    setAudioPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [audioFile]);

  const limitReached = !isAdmin && uploadsUsed >= uploadsLimit;
  const canSell = isAdmin || !requireCertifiedForSale || isCertifiedArtist;

  const myRecentTracks = useMemo(() => {
    const owned = isAdmin
      ? tracks
      : tracks.filter((t) => currentUid && (t.ownerUid === currentUid || t.artistId === currentUid));
    return owned.slice(0, 8);
  }, [tracks, isAdmin, currentUid]);

  const knownArtists = useMemo(() => {
    const names = new Set<string>();
    if (defaultArtistName) names.add(defaultArtistName);
    for (const u of allUsers) {
      const n = (u.artistName || u.displayName || '').trim();
      if (n) names.add(n);
    }
    for (const t of tracks) {
      if (t.artistName?.trim()) names.add(t.artistName.trim());
    }
    return Array.from(names).slice(0, 40);
  }, [defaultArtistName, allUsers, tracks]);

  const completionChecks = useMemo(
    () => [
      { id: 'title', label: 'Titre de la chanson renseigné', done: title.trim().length >= 1 },
      { id: 'artist', label: 'Nom d’artiste défini', done: artistName.trim().length >= 1 },
      { id: 'audio', label: 'Fichier audio importé (ou synthé de secours)', done: Boolean(audioFile), optional: true },
      { id: 'cover', label: 'Pochette carrée ajoutée (ou thème couleur)', done: Boolean(coverPreview), optional: true },
      { id: 'credits', label: 'Crédits ou paroles complétés', done: Boolean(producer || composer || lyricist || lyrics.trim()), optional: true },
      { id: 'rights', label: 'Déclaration des droits d’auteur validée', done: rightsDeclared },
    ],
    [title, artistName, audioFile, coverPreview, producer, composer, lyricist, lyrics, rightsDeclared]
  );

  const readinessPct = useMemo(() => {
    const done = completionChecks.filter((c) => c.done).length;
    return Math.round((done / completionChecks.length) * 100);
  }, [completionChecks]);

  const handleAudioPick = async (file?: File) => {
    if (!file) return;
    setError('');
    setAudioFile(file);
    const dur = await getAudioDurationFromFile(file);
    setDurationSec(Math.min(7200, Math.max(10, Math.round(dur || 180))));
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 120));
    }
  };

  const handleCoverPick = async (file?: File) => {
    if (!file) return;
    setError('');
    try {
      let out = await compressImageToDataUrl(file, 640, 0.72);
      if (out.length > 145000) {
        out = await compressImageToDataUrl(file, 460, 0.6);
      }
      setCoverPreview(out);
    } catch {
      setError('Image de pochette invalide.');
    }
  };

  const handleGalleryPick = async (files: FileList | null) => {
    if (!files) return;
    const list = Array.from(files).slice(0, Math.max(0, 4 - galleryImages.length));
    if (list.length === 0) return;
    try {
      const added: string[] = [];
      for (const f of list) {
        added.push(await compressImageToDataUrl(f, 520, 0.6));
      }
      setGalleryImages((prev) => [...prev, ...added].slice(0, 4));
    } catch {
      setError('Impossible de traiter certaines photos.');
    }
  };

  const handleShortVideoPick = async (files: FileList | null) => {
    if (!files) return;
    const list = Array.from(files).slice(0, Math.max(0, 3 - shortVideos.length));
    if (list.length === 0) return;
    try {
      const added: TrackShortVideo[] = [];
      for (const f of list) {
        const key = `svid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveLocalVideoBlob(key, f);
        const { posterDataUrl, durationSec: dur } = await extractVideoPosterAndDuration(f);
        added.push({
          title: f.name.replace(/\.[^.]+$/, '').slice(0, 60),
          localKey: key,
          posterDataUrl: posterDataUrl || undefined,
          durationSec: dur,
        });
      }
      setShortVideos((prev) => [...prev, ...added].slice(0, 3));
    } catch {
      setError('Impossible d’ajouter cette vidéo courte.');
    }
  };

  const resetForm = () => {
    setTitle('');
    setAlbum(releaseType === 'single' ? 'Single' : '');
    setLyrics('');
    setCoverPreview('');
    setGalleryImages([]);
    setShortVideos([]);
    setAudioFile(null);
    setProducer('');
    setComposer('');
    setLyricist('');
    setRightsHolder('');
    setLabel('');
    setIsrc('');
    setForSale(false);
    setRightsDeclared(false);
    setStep('release');
  };

  const submitRelease = async (targetStatus: 'published' | 'draft') => {
    setError('');
    setSuccessMsg('');

    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    if (!title.trim()) {
      setStep('release');
      setError('Indiquez le titre de votre chanson avant de continuer.');
      return;
    }
    if (!artistName.trim()) {
      setStep('release');
      setError('Indiquez le nom de l’artiste.');
      return;
    }
    if (targetStatus === 'published' && !rightsDeclared) {
      setStep('rights');
      setError('Veuillez cocher la déclaration des droits d’auteur pour publier sur Sonora.');
      return;
    }
    if (targetStatus === 'published' && limitReached) {
      setError(`Quota mensuel atteint (${uploadsUsed}/${uploadsLimit}). Activez une offre Créateur pour publier davantage.`);
      return;
    }
    const rawPrice = Number(price) || 0;
    if (forSale && !canSell) {
      setStep('rights');
      setError('La vente payante est réservée aux artistes certifiés (l’écoute gratuite reste ouverte à tous).');
      return;
    }
    if (forSale && (rawPrice < minTrackPrice || rawPrice > maxTrackPrice)) {
      setStep('rights');
      setError(`Le prix doit être compris entre ${minTrackPrice} et ${maxTrackPrice} ${currencySymbol}.`);
      return;
    }

    setSubmitting(true);
    try {
      let localAudioKey: string | undefined;
      if (audioFile) {
        localAudioKey = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveLocalAudioBlob(localAudioKey, audioFile);
      }

      const creditsObj: TrackCredits = {};
      if (producer.trim()) creditsObj.producer = producer.trim().slice(0, 100);
      if (composer.trim()) creditsObj.composer = composer.trim().slice(0, 100);
      if (lyricist.trim()) creditsObj.lyricist = lyricist.trim().slice(0, 100);
      if (rightsHolder.trim()) creditsObj.rightsHolder = rightsHolder.trim().slice(0, 100);
      if (label.trim()) creditsObj.label = label.trim().slice(0, 100);
      if (isrc.trim()) creditsObj.isrc = isrc.trim().slice(0, 40);

      await onPublish({
        title: title.trim().slice(0, 120),
        artistName: artistName.trim().slice(0, 100),
        album: (releaseType === 'single' ? album.trim() || 'Single' : album.trim() || title.trim()).slice(0, 120),
        releaseType,
        forSale: Boolean(forSale && rawPrice > 0),
        price: forSale && rawPrice > 0 ? Math.round(rawPrice) : undefined,
        credits: Object.keys(creditsObj).length > 0 ? creditsObj : undefined,
        galleryImages: galleryImages.length > 0 ? galleryImages : undefined,
        shortVideos: shortVideos.length > 0 ? shortVideos : undefined,
        rightsDeclared,
        genre,
        durationSec: Math.min(7200, Math.max(10, Math.round(durationSec || 180))),
        synthPreset,
        coverTheme,
        coverPreview: coverPreview && coverPreview.length <= 160000 ? coverPreview : undefined,
        localAudioKey,
        audioFileName: audioFile?.name.slice(0, 150),
        lyrics: lyrics.trim() ? lyrics.trim().slice(0, 1950) : undefined,
        status: targetStatus,
      });

      setSuccessMsg(
        targetStatus === 'published'
          ? `« ${title.trim()} » est maintenant publié dans le catalogue Sonora !`
          : `Brouillon « ${title.trim()} » enregistré avec succès.`
      );
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const goNext = () => {
    if (stepIndex < STEPS.length - 1) setStep(STEPS[stepIndex + 1].id);
  };
  const goPrev = () => {
    if (stepIndex > 0) setStep(STEPS[stepIndex - 1].id);
  };

  const previewGrad = THEME_GRADIENTS[coverTheme] || THEME_GRADIENTS.emerald;

  return (
    <div className="max-w-7xl mx-auto pb-16 space-y-6">
      {/* Spotify for Artists-style Studio Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0F2A1A] via-[#121212] to-[#0D081C] border border-[#1DB954]/30 p-6 md:p-7 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1DB954]">
            <Disc3 className="w-4 h-4" />
            {isAdmin ? 'Sonora for Artists · Mode Administrateur Illimité' : 'Sonora for Artists · Espace de Publication'}
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Publier une chanson, un EP ou un album
          </h1>
          <p className="text-xs md:text-sm text-zinc-300/85">
            {isAdmin
              ? 'Publiez librement pour n’importe quel artiste officiel ou le catalogue Sonora, avec suivi complet et écoute gratuite garantie.'
              : 'Organisez votre sortie étape par étape (audio, pochette, crédits, paroles et droits) comme dans un studio professionnel.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-4 py-2 rounded-xl bg-black/50 border border-zinc-800 text-xs">
            <div className="text-[10px] text-zinc-400 uppercase font-semibold">Quota mensuel</div>
            <div className="font-extrabold text-[#1DB954] tabular-nums">
              {isAdmin ? 'Illimité (Admin)' : `${uploadsUsed} / ${uploadsLimit} titres`}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenStudio}
            className="px-4 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-white cursor-pointer"
          >
            Mon Studio Artiste
          </button>
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2.5 rounded-full bg-[#1DB954]/15 hover:bg-[#1DB954]/25 border border-[#1DB954]/40 text-xs font-semibold text-[#1DB954] cursor-pointer"
            >
              Console Admin
            </button>
          )}
        </div>
      </div>

      {/* Stepper Bar (Spotify-like crisp horizontal steps) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const completed =
            (s.id === 'release' && title.trim().length > 0 && artistName.trim().length > 0) ||
            (s.id === 'media' && Boolean(coverPreview)) ||
            (s.id === 'credits' && Boolean(producer || composer || lyrics.trim())) ||
            (s.id === 'rights' && rightsDeclared);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                active
                  ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                  : 'bg-[#121212] border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-extrabold ${
                  active
                    ? 'bg-[#1DB954] text-black'
                    : completed
                    ? 'bg-emerald-500/20 text-[#1DB954]'
                    : 'bg-zinc-900 text-zinc-400'
                }`}
              >
                {completed && !active ? <Check className="w-3.5 h-3.5" /> : s.num}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold flex items-center gap-1 truncate">
                  <Icon className="w-3 h-3 shrink-0 opacity-75" />
                  <span className="truncate">{s.label}</span>
                </div>
                <div className="text-[10px] text-zinc-500 truncate mt-0.5">{s.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {successMsg && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-500/15 border border-[#1DB954]/40 text-xs font-semibold text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-[#1DB954] shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-semibold text-rose-200">
          {error}
        </div>
      )}

      {!isAuthenticated && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#191230] border border-[#8B2DF5]/40 text-xs text-purple-100">
          <span>
            Connectez-vous à votre compte Sonora pour enregistrer et publier votre sortie.
          </span>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-4 py-2 rounded-full bg-[#1DB954] text-black font-bold cursor-pointer"
          >
            Se connecter
          </button>
        </div>
      )}

      {/* Main Split Workspace: Left Form / Right Live Spotify Preview */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-5">
          {/* STEP 1: RELEASE & AUDIO */}
          {step === 'release' && (
            <div className="space-y-5">
              <div className="border-b border-zinc-800 pb-3">
                <h2 className="text-lg font-extrabold text-white">1. Sortie & Fichier Audio</h2>
                <p className="text-xs text-zinc-400">
                  Choisissez le format de sortie, importez votre master audio et renseignez les métadonnées principales.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Format de sortie</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'single', label: 'Single', sub: '1 titre' },
                      { id: 'ep', label: 'EP', sub: 'Mini-album' },
                      { id: 'album', label: 'Album', sub: 'Projet complet' },
                    ] as const
                  ).map((rt) => (
                    <button
                      key={rt.id}
                      type="button"
                      onClick={() => {
                        setReleaseType(rt.id);
                        if (rt.id === 'single' && !album) setAlbum('Single');
                        if (rt.id !== 'single' && album === 'Single') setAlbum('');
                      }}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                        releaseType === rt.id
                          ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <div className="text-sm font-bold">{rt.label}</div>
                      <div className="text-[11px] opacity-70">{rt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Audio Dropzone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f && f.type.startsWith('audio/')) void handleAudioPick(f);
                }}
                className="rounded-2xl border-2 border-dashed border-zinc-700 hover:border-[#1DB954] bg-zinc-950 p-5 space-y-3 transition-colors"
              >
                <label className="flex flex-wrap items-center gap-4 cursor-pointer">
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => void handleAudioPick(e.target.files?.[0])}
                    className="hidden"
                  />
                  <div className="w-12 h-12 rounded-2xl bg-[#1DB954]/15 flex items-center justify-center shrink-0">
                    <Music className="w-6 h-6 text-[#1DB954]" />
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    {audioFile ? (
                      <>
                        <div className="text-sm font-bold text-[#1DB954] truncate">{audioFile.name}</div>
                        <div className="text-xs text-zinc-400 tabular-nums">
                          Durée détectée : {formatDuration(durationSec)} · Prêt pour l’écoute
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-sm font-bold text-white">
                          Glissez ou importez votre fichier audio (MP3, WAV, M4A)
                        </div>
                        <div className="text-xs text-zinc-400">
                          Optionnel : si aucun fichier n’est joint, le style instrumental sélectionné sera lu automatiquement.
                        </div>
                      </>
                    )}
                  </div>
                  <span className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold shrink-0">
                    {audioFile ? 'Remplacer' : 'Choisir audio'}
                  </span>
                </label>

                {audioPreviewUrl && (
                  <audio controls src={audioPreviewUrl} className="w-full h-9" />
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-zinc-300">Titre de la chanson *</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex. Soleil d’Abidjan"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-zinc-300">
                    Nom d’artiste * {isAdmin && <span className="text-[#1DB954]">(choix libre admin)</span>}
                  </span>
                  <input
                    type="text"
                    list="sonora-known-artists"
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                    placeholder="Nom de scène ou groupe"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#1DB954]"
                  />
                  <datalist id="sonora-known-artists">
                    {knownArtists.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </label>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-zinc-300">Genre musical</span>
                  <select
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
                  >
                    {musicStyles.map((st) => (
                      <option key={st.id} value={st.name}>
                        {st.name}
                        {st.isUpcoming ? ' (Nouveau)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-zinc-300">
                    {releaseType === 'single' ? 'Nom de sortie' : `Nom de l’${releaseType.toUpperCase()}`}
                  </span>
                  <input
                    type="text"
                    value={album}
                    onChange={(e) => setAlbum(e.target.value)}
                    placeholder={releaseType === 'single' ? 'Single' : 'Ex. Nuit Dorée'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-zinc-300">Instrumental de secours</span>
                  <select
                    value={synthPreset}
                    onChange={(e) => setSynthPreset(e.target.value as SynthPreset)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
                  >
                    <option value="afrobeats">Afrobeats</option>
                    <option value="rnb">R&B</option>
                    <option value="hiphop">Hip-Hop</option>
                    <option value="acoustic">Acoustique</option>
                    <option value="electro">Électro</option>
                    <option value="jazz">Jazz</option>
                    <option value="podcast">Podcast</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {/* STEP 2: COVER & MEDIA */}
          {step === 'media' && (
            <div className="space-y-5">
              <div className="border-b border-zinc-800 pb-3">
                <h2 className="text-lg font-extrabold text-white">2. Pochette & Médias Visuels</h2>
                <p className="text-xs text-zinc-400">
                  Importez une pochette carrée haute qualité, des photos de session et des extraits vidéo courts (Canvas/Teasers).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                <div
                  className={`w-28 h-28 rounded-xl overflow-hidden shrink-0 border border-zinc-700 bg-gradient-to-br ${previewGrad} flex items-center justify-center`}
                >
                  {coverPreview ? (
                    <img src={coverPreview} alt="Pochette" className="w-full h-full object-cover" />
                  ) : (
                    <Disc3 className="w-10 h-10 text-white/60" />
                  )}
                </div>
                <div className="space-y-2.5 flex-1 min-w-[200px]">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1DB954] text-black text-xs font-bold cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleCoverPick(e.target.files?.[0])}
                      className="hidden"
                    />
                    <ImagePlus className="w-4 h-4" />
                    {coverPreview ? 'Changer la pochette' : 'Importer une pochette'}
                  </label>
                  <p className="text-[11px] text-zinc-400">
                    Compression automatique rapide pour un chargement instantané sur mobile et ordinateur.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.keys(THEME_GRADIENTS).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setCoverTheme(t)}
                        className={`px-3 py-1 rounded-full text-[11px] capitalize border cursor-pointer ${
                          coverTheme === t
                            ? 'border-[#1DB954] bg-[#1DB954]/20 text-white font-semibold'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white inline-flex items-center gap-1.5">
                      <ImagePlus className="w-4 h-4 text-[#1DB954]" />
                      Photos artiste ({galleryImages.length}/4)
                    </span>
                    <label className="text-[#1DB954] font-semibold hover:underline cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => void handleGalleryPick(e.target.files)}
                        className="hidden"
                      />
                      Ajouter
                    </label>
                  </div>
                  {galleryImages.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2">
                      {galleryImages.map((src, i) => (
                        <img key={i} src={src} alt="" className="w-full aspect-square object-cover rounded-lg border border-zinc-800" />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-500">Aucune photo ajoutée.</p>
                  )}
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white inline-flex items-center gap-1.5">
                      <Film className="w-4 h-4 text-[#FFB800]" />
                      Teasers vidéo ({shortVideos.length}/3)
                    </span>
                    <label className="text-[#FFB800] font-semibold hover:underline cursor-pointer">
                      <input
                        type="file"
                        accept="video/*"
                        multiple
                        onChange={(e) => void handleShortVideoPick(e.target.files)}
                        className="hidden"
                      />
                      Ajouter
                    </label>
                  </div>
                  {shortVideos.length > 0 ? (
                    <div className="space-y-1.5">
                      {shortVideos.map((v, i) => (
                        <div key={i} className="text-[11px] text-zinc-300 truncate bg-zinc-900 rounded-lg px-2.5 py-1.5">
                          {v.title} · {formatDuration(v.durationSec || 0)}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-500">Aucun teaser vidéo court ajouté.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: CREDITS & LYRICS */}
          {step === 'credits' && (
            <div className="space-y-5">
              <div className="border-b border-zinc-800 pb-3">
                <h2 className="text-lg font-extrabold text-white">3. Crédits Musicaux & Paroles</h2>
                <p className="text-xs text-zinc-400">
                  Renseignez les intervenants de la production et les paroles officielles affichées dans le lecteur.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1 block">
                  <span className="text-zinc-400 font-semibold">Producteur / Beatmaker</span>
                  <input value={producer} onChange={(e) => setProducer(e.target.value)} placeholder="Ex. DJ Horizon" className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white" />
                </label>
                <label className="space-y-1 block">
                  <span className="text-zinc-400 font-semibold">Compositeur</span>
                  <input value={composer} onChange={(e) => setComposer(e.target.value)} placeholder="Nom du compositeur" className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white" />
                </label>
                <label className="space-y-1 block">
                  <span className="text-zinc-400 font-semibold">Auteur / Parolier</span>
                  <input value={lyricist} onChange={(e) => setLyricist(e.target.value)} placeholder="Nom de l’auteur" className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white" />
                </label>
                <label className="space-y-1 block">
                  <span className="text-zinc-400 font-semibold">Ayant droit / Éditeur</span>
                  <input value={rightsHolder} onChange={(e) => setRightsHolder(e.target.value)} placeholder="Ex. Sonora Records" className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white" />
                </label>
                <label className="space-y-1 block">
                  <span className="text-zinc-400 font-semibold">Label (optionnel)</span>
                  <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Indépendant ou nom du label" className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white" />
                </label>
                <label className="space-y-1 block">
                  <span className="text-zinc-400 font-semibold">Code ISRC (optionnel)</span>
                  <input value={isrc} onChange={(e) => setIsrc(e.target.value)} placeholder="Ex. CI-SON-26-00001" className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-mono" />
                </label>
              </div>
              <label className="space-y-1.5 block text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400 font-semibold">Paroles (optionnel)</span>
                  <span className="text-zinc-500 tabular-nums">{lyrics.length}/1950</span>
                </div>
                <textarea
                  rows={6}
                  maxLength={1950}
                  value={lyrics}
                  onChange={(e) => setLyrics(e.target.value)}
                  placeholder="Écrivez ou collez les paroles ligne par ligne..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white resize-none focus:outline-none focus:border-[#1DB954]"
                />
              </label>
            </div>
          )}

          {/* STEP 4: MONETIZATION & RIGHTS */}
          {step === 'rights' && (
            <div className="space-y-5">
              <div className="border-b border-zinc-800 pb-3">
                <h2 className="text-lg font-extrabold text-white">4. Vente Optionnelle & Droits d’Auteur</h2>
                <p className="text-xs text-zinc-400">
                  Sur Sonora, l’écoute en streaming reste gratuite pour tout le public. Vous pouvez proposer ce titre en achat individuel.
                </p>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={forSale}
                      disabled={!canSell}
                      onChange={(e) => setForSale(e.target.checked)}
                      className="accent-[#1DB954] w-4 h-4 disabled:opacity-40"
                    />
                    <ShoppingBag className="w-4 h-4 text-[#FFB800]" />
                    Proposer ce titre à l’achat individuel
                  </label>
                  {forSale && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={minTrackPrice}
                        max={maxTrackPrice}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-28 px-3 py-1.5 rounded-lg bg-[#121212] border border-zinc-700 text-sm font-bold text-white tabular-nums"
                      />
                      <span className="text-xs font-bold text-[#FFB800]">{currencySymbol}</span>
                    </div>
                  )}
                </div>

                {!canSell ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                    <span>
                      Artiste non certifié : publication & écoute gratuite autorisées. La vente individuelle requiert la certification.
                    </span>
                    {onOpenVerification && (
                      <button
                        type="button"
                        onClick={onOpenVerification}
                        className="font-bold underline cursor-pointer"
                      >
                        Demander la certification
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-400">
                    Fourchette tarifaire autorisée : {formatMoney(minTrackPrice, currencySymbol)} à {formatMoney(maxTrackPrice, currencySymbol)}.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setRightsDeclared((v) => !v)}
                className={`w-full flex items-start gap-3 p-4 rounded-2xl border text-left text-xs transition-colors cursor-pointer ${
                  rightsDeclared
                    ? 'bg-[#1DB954]/10 border-[#1DB954]/50 text-emerald-100'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                }`}
              >
                {rightsDeclared ? (
                  <CheckSquare className="w-5 h-5 text-[#1DB954] shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-5 h-5 text-zinc-500 shrink-0 mt-0.5" />
                )}
                <span className="leading-relaxed">
                  <strong className="text-white block mb-0.5">
                    Déclaration obligatoire des droits d’auteur
                  </strong>
                  Je certifie détenir l’ensemble des droits d’exploitation ou autorisations nécessaires sur cet enregistrement et ses visuels, et j’accepte la modération de Sonora.
                </span>
              </button>
            </div>
          )}

          {/* STEP 5: REVIEW & PUBLISH */}
          {step === 'review' && (
            <div className="space-y-5">
              <div className="border-b border-zinc-800 pb-3">
                <h2 className="text-lg font-extrabold text-white">5. Vérification & Publication Officielle</h2>
                <p className="text-xs text-zinc-400">
                  Contrôlez chaque point ci-dessous puis publiez votre sortie ou sauvegardez-la en brouillon.
                </p>
              </div>

              <div className="space-y-2">
                {completionChecks.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs ${
                      c.done
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-100'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {c.done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1DB954]" />
                      ) : (
                        <Square className="w-4 h-4 text-zinc-600" />
                      )}
                      {c.label}
                    </span>
                    <span className="text-[10px] font-semibold uppercase">
                      {c.done ? 'OK' : c.optional ? 'Optionnel' : 'Requis'}
                    </span>
                  </div>
                ))}
              </div>

              {limitReached && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200">
                  <span>Quota mensuel atteint ({uploadsUsed}/{uploadsLimit}).</span>
                  {onOpenSubscriptions && (
                    <button
                      type="button"
                      onClick={onOpenSubscriptions}
                      className="font-bold underline cursor-pointer"
                    >
                      Voir les formules Créateurs
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitRelease('draft')}
                  className="px-5 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Enregistrer en brouillon
                </button>
                <button
                  type="button"
                  disabled={submitting || limitReached}
                  onClick={() => void submitRelease('published')}
                  className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-sm font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  {submitting ? 'Publication...' : 'Publier sur Sonora'}
                </button>
              </div>
            </div>
          )}

          {/* Bottom Step Navigation */}
          <div className="flex items-center justify-between gap-2 pt-4 border-t border-zinc-800">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={goPrev}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 disabled:opacity-30 text-xs font-semibold text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Précédent
            </button>
            {stepIndex < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-white hover:bg-zinc-200 text-black text-xs font-bold cursor-pointer"
              >
                Étape suivante <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-[11px] text-[#1DB954] font-semibold">
                Dernière étape · prêt à publier
              </span>
            )}
          </div>
        </div>

        {/* Right Sticky Spotify Release Preview Card */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-400 uppercase tracking-wider inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1DB954]" />
                Aperçu sur Sonora
              </span>
              <span className="font-mono font-bold text-[#1DB954] tabular-nums">{readinessPct}%</span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-[#1DB954] transition-all"
                style={{ width: `${readinessPct}%` }}
              />
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div
                className={`w-full aspect-square rounded-xl overflow-hidden bg-gradient-to-br ${previewGrad} flex items-center justify-center relative`}
              >
                {coverPreview ? (
                  <img src={coverPreview} alt="Aperçu pochette" className="w-full h-full object-cover" />
                ) : (
                  <Disc3 className="w-20 h-20 text-white/35" />
                )}
                <div className="absolute bottom-3 right-3 w-11 h-11 rounded-full bg-[#1DB954] text-black flex items-center justify-center shadow-xl">
                  <Play className="w-5 h-5 fill-black ml-0.5" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#1DB954]">
                  {releaseType === 'single' ? 'Single' : releaseType.toUpperCase()} · {genre}
                </div>
                <div className="text-lg font-extrabold text-white truncate">
                  {title.trim() || 'Titre de votre chanson'}
                </div>
                <div className="text-xs text-zinc-400 truncate">
                  {artistName.trim() || defaultArtistName} · {album.trim() || 'Single'} · {formatDuration(durationSec)}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="text-emerald-300 font-semibold">Écoute gratuite</span>
                {forSale && Number(price) > 0 && (
                  <span className="text-[#FFB800] font-semibold">
                    · Achat {formatMoney(Number(price), currencySymbol)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Published Releases & Drafts */}
      {isAuthenticated && myRecentTracks.length > 0 && (
        <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-white">
              {isAdmin ? 'Dernières sorties du catalogue Sonora' : 'Mes dernières publications & brouillons'}
            </h3>
            <span className="text-xs text-zinc-400 tabular-nums">{myRecentTracks.length} titre(s)</span>
          </div>
          <div className="divide-y divide-zinc-800/70">
            {myRecentTracks.map((tr) => (
              <div key={tr.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onPlayTrack(tr)}
                    className="w-8 h-8 rounded-full bg-zinc-900 hover:bg-[#1DB954] hover:text-black flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </button>
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{tr.title}</div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {tr.artistName} · {tr.genre || 'Général'} · {formatDuration(tr.durationSec)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[11px] font-semibold ${
                      tr.status === 'draft' ? 'text-amber-300' : 'text-[#1DB954]'
                    }`}
                  >
                    {tr.status === 'draft' ? 'Brouillon' : 'Publié'}
                  </span>
                  {(isAdmin || tr.ownerUid === currentUid) && (
                    <button
                      type="button"
                      onClick={() => void onDeleteTrack(tr.id)}
                      title="Supprimer"
                      className="p-1.5 rounded-full bg-zinc-900 hover:bg-rose-950 text-zinc-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
