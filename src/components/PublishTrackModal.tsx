import React, { useState } from 'react';
import {
  CheckSquare,
  Film,
  ImagePlus,
  Music,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { MusicStyle, ReleaseType, SynthPreset, TrackCredits, TrackShortVideo } from '../types';
import {
  compressImageToDataUrl,
  extractVideoPosterAndDuration,
  getAudioDurationFromFile,
  saveLocalAudioBlob,
  saveLocalVideoBlob,
} from '../utils/mediaStorage';

interface PublishTrackModalProps {
  isOpen: boolean;
  defaultArtistName: string;
  currencySymbol?: string;
  minTrackPrice?: number;
  maxTrackPrice?: number;
  requireCertifiedForSale?: boolean;
  isCertifiedArtist?: boolean;
  onOpenVerification?: () => void;
  musicStyles: MusicStyle[];
  isUnlimitedAdmin?: boolean;
  uploadsUsed: number;
  uploadsLimit: number;
  onClose: () => void;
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
}

export const PublishTrackModal: React.FC<PublishTrackModalProps> = ({
  isOpen,
  defaultArtistName,
  currencySymbol = 'FCFA',
  minTrackPrice = 0,
  maxTrackPrice = 100000,
  requireCertifiedForSale = false,
  isCertifiedArtist = false,
  onOpenVerification,
  musicStyles,
  isUnlimitedAdmin = false,
  uploadsUsed,
  uploadsLimit,
  onClose,
  onPublish,
}) => {
  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState(defaultArtistName);
  const [releaseType, setReleaseType] = useState<ReleaseType>('single');
  const [album, setAlbum] = useState('Single');
  const [genre, setGenre] = useState(musicStyles[0]?.name || 'Afrobeats');
  const [durationSec, setDurationSec] = useState(195);
  const [synthPreset, setSynthPreset] = useState<SynthPreset>('afrobeats');
  const [coverTheme, setCoverTheme] = useState('violet');
  const [coverPreview, setCoverPreview] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [shortVideos, setShortVideos] = useState<TrackShortVideo[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const limitReached = !isUnlimitedAdmin && uploadsUsed >= uploadsLimit;

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 700, 0.72);
      setCoverPreview(compressed);
    } catch {
      setError('Image de pochette invalide.');
    }
  };

  const handleGalleryPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - galleryImages.length);
    if (files.length === 0) return;
    try {
      const next: string[] = [];
      for (const f of files) {
        next.push(await compressImageToDataUrl(f, 540, 0.62));
      }
      setGalleryImages((prev) => [...prev, ...next].slice(0, 4));
    } catch {
      setError('Impossible de traiter certaines photos.');
    }
  };

  const handleShortVideoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3 - shortVideos.length);
    if (files.length === 0) return;
    try {
      const added: TrackShortVideo[] = [];
      for (const f of files) {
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
      setError('Impossible de traiter cette vidéo courte.');
    }
  };

  const handleAudioPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setAudioFile(file);
    const dur = await getAudioDurationFromFile(file);
    setDurationSec(dur);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Indiquez le titre de votre chanson.');
      return;
    }
    if (!rightsDeclared) {
      setError('Veuillez confirmer que vous détenez les droits nécessaires sur ce contenu.');
      return;
    }
    if (limitReached) {
      setError(
        `Limite mensuelle atteinte (${uploadsUsed}/${uploadsLimit} titres). Activez une offre Créateur pour publier davantage.`
      );
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      let localAudioKey: string | undefined;
      if (audioFile) {
        localAudioKey = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveLocalAudioBlob(localAudioKey, audioFile);
      }

      const creditsObj: TrackCredits = {};
      if (producer.trim()) creditsObj.producer = producer.trim();
      if (composer.trim()) creditsObj.composer = composer.trim();
      if (lyricist.trim()) creditsObj.lyricist = lyricist.trim();
      if (rightsHolder.trim()) creditsObj.rightsHolder = rightsHolder.trim();
      if (label.trim()) creditsObj.label = label.trim();
      if (isrc.trim()) creditsObj.isrc = isrc.trim();

      const canSell = isUnlimitedAdmin || !requireCertifiedForSale || isCertifiedArtist;
      if (forSale && !canSell) {
        setError('La vente payante est réservée aux artistes certifiés. L’écoute gratuite reste ouverte.');
        setSubmitting(false);
        return;
      }
      const rawPrice = Number(price) || 0;
      if (forSale && (rawPrice < minTrackPrice || rawPrice > maxTrackPrice)) {
        setError(`Le prix doit être compris entre ${minTrackPrice} et ${maxTrackPrice} ${currencySymbol}.`);
        setSubmitting(false);
        return;
      }
      const parsedPrice = forSale ? Math.max(0, rawPrice) : 0;

      await onPublish({
        title: title.trim(),
        artistName: artistName.trim() || defaultArtistName,
        album: releaseType === 'single' ? album.trim() || 'Single' : album.trim() || title.trim(),
        releaseType,
        forSale: Boolean(forSale && parsedPrice > 0),
        price: parsedPrice > 0 ? parsedPrice : undefined,
        credits: Object.keys(creditsObj).length > 0 ? creditsObj : undefined,
        galleryImages: galleryImages.length > 0 ? galleryImages : undefined,
        shortVideos: shortVideos.length > 0 ? shortVideos : undefined,
        rightsDeclared: true,
        genre,
        durationSec,
        synthPreset,
        coverTheme,
        coverPreview: coverPreview || undefined,
        localAudioKey,
        audioFileName: audioFile?.name.slice(0, 150),
        lyrics: lyrics.trim() || undefined,
        status: 'published',
      });

      setTitle('');
      setLyrics('');
      setCoverPreview('');
      setGalleryImages([]);
      setShortVideos([]);
      setAudioFile(null);
      setRightsDeclared(false);
      setForSale(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la publication.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl bg-[#130E24] border border-[#2C2050] rounded-3xl p-6 space-y-4 relative my-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-4 right-4 text-purple-200/60 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <p className="text-xs font-semibold text-[#1DB954]">
            Publication ouverte (artistes certifiés & indépendants) · Quota :{' '}
            {isUnlimitedAdmin ? 'Illimité (Admin)' : `${uploadsUsed}/${uploadsLimit} ce mois`}
          </p>
          <h2 className="text-xl font-display font-extrabold text-white mt-0.5">
            Publier un single, EP ou album
          </h2>
        </div>

        {/* Release type selector */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'single', label: 'Single' },
              { id: 'ep', label: 'EP' },
              { id: 'album', label: 'Album' },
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
              className={`py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                releaseType === rt.id
                  ? 'bg-[#8B2DF5] border-[#A855F7] text-white'
                  : 'bg-[#0D081C] border-[#2C2050] text-purple-200/70 hover:text-white'
              }`}
            >
              {rt.label}
            </button>
          ))}
        </div>

        {/* Audio File Upload */}
        <label className="flex items-center gap-3.5 p-4 rounded-2xl border border-dashed border-[#3B2B6E] hover:border-[#8B2DF5] bg-[#0D081C] cursor-pointer transition-colors">
          <input type="file" accept="audio/*" onChange={handleAudioPick} className="hidden" />
          <div className="w-10 h-10 rounded-xl bg-[#1DB954]/15 flex items-center justify-center shrink-0">
            <Music className="w-5 h-5 text-[#1DB954]" />
          </div>
          <div className="min-w-0 flex-1">
            {audioFile ? (
              <>
                <p className="text-sm font-semibold text-[#1DB954] truncate">{audioFile.name}</p>
                <p className="text-xs text-purple-200/60 tabular-nums">
                  Durée détectée : {Math.floor(durationSec / 60)}:
                  {(durationSec % 60).toString().padStart(2, '0')}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-white">
                  Importer votre fichier audio (MP3, WAV, M4A)
                </p>
                <p className="text-xs text-purple-200/55">
                  Écoute gratuite garantie sur Sonora · Sinon l’instrumental du style est joué.
                </p>
              </>
            )}
          </div>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-purple-100/80 block mb-1">Titre *</label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex : Soleil d’Abidjan"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white focus:outline-none focus:border-[#8B2DF5]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-purple-100/80 block mb-1">Nom d’artiste *</label>
            <input
              required
              type="text"
              value={artistName}
              onChange={(e) => setArtistName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white focus:outline-none focus:border-[#8B2DF5]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-semibold text-purple-100/80 block mb-1">Genre</label>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
            >
              {musicStyles.map((st) => (
                <option key={st.id} value={st.name}>
                  {st.name}
                  {st.isUpcoming ? ' (Nouveau)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-purple-100/80 block mb-1">
              {releaseType === 'single' ? 'Nom de sortie' : `Nom de l’${releaseType.toUpperCase()}`}
            </label>
            <input
              type="text"
              value={album}
              onChange={(e) => setAlbum(e.target.value)}
              placeholder={releaseType === 'single' ? 'Single' : 'Ex : Nuit Dorée'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-purple-100/80 block mb-1">Style audio</label>
            <select
              value={synthPreset}
              onChange={(e) => setSynthPreset(e.target.value as SynthPreset)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white"
            >
              <option value="afrobeats">Afrobeats</option>
              <option value="rnb">R&B</option>
              <option value="hiphop">Hip-Hop</option>
              <option value="acoustic">Acoustique</option>
              <option value="electro">Électro</option>
              <option value="jazz">Jazz</option>
              <option value="podcast">Podcast</option>
            </select>
          </div>
        </div>

        {/* Cover + Gallery + Short videos */}
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1A1333] border border-[#2C2050] hover:border-[#8B2DF5] text-xs font-semibold text-purple-100 cursor-pointer">
            <input type="file" accept="image/*" onChange={handleCoverPick} className="hidden" />
            <ImagePlus className="w-4 h-4 text-[#A855F7]" />
            {coverPreview ? 'Changer pochette' : 'Pochette'}
          </label>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1A1333] border border-[#2C2050] hover:border-[#8B2DF5] text-xs font-semibold text-purple-100 cursor-pointer">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleGalleryPick}
              className="hidden"
            />
            <ImagePlus className="w-4 h-4 text-[#1DB954]" />
            Photos ({galleryImages.length}/4)
          </label>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1A1333] border border-[#2C2050] hover:border-[#8B2DF5] text-xs font-semibold text-purple-100 cursor-pointer">
            <input
              type="file"
              accept="video/*"
              multiple
              onChange={handleShortVideoPick}
              className="hidden"
            />
            <Film className="w-4 h-4 text-[#FFB800]" />
            Vidéos courtes ({shortVideos.length}/3)
          </label>
          {coverPreview && (
            <img
              src={coverPreview}
              alt="Pochette"
              className="w-9 h-9 rounded-lg object-cover border border-[#2C2050] ml-auto"
            />
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['violet', 'emerald', 'amber', 'teal', 'indigo', 'bronze'].map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setCoverTheme(t)}
              className={`px-2.5 py-1 rounded-full text-[11px] capitalize border cursor-pointer ${
                coverTheme === t
                  ? 'border-[#8B2DF5] text-white bg-[#8B2DF5]/25'
                  : 'border-[#2C2050] text-purple-200/60'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Optional individual sale price */}
        <div className="rounded-2xl bg-[#0D081C] border border-[#241B40] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
              <input
                type="checkbox"
                checked={forSale}
                disabled={!isUnlimitedAdmin && requireCertifiedForSale && !isCertifiedArtist}
                onChange={(e) => setForSale(e.target.checked)}
                className="accent-[#FFB800] w-4 h-4 disabled:opacity-40"
              />
              <ShoppingBag className="w-4 h-4 text-[#FFB800]" />
              Proposer à l’achat individuel (écoute gratuite maintenue)
            </label>
            {forSale && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={minTrackPrice}
                  max={maxTrackPrice}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-24 px-3 py-1.5 rounded-lg bg-[#130E24] border border-[#2C2050] text-xs text-white tabular-nums"
                />
                <span className="text-xs font-semibold text-amber-300">{currencySymbol}</span>
              </div>
            )}
          </div>
          {!isUnlimitedAdmin && requireCertifiedForSale && !isCertifiedArtist ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-300">
              <span>
                Artiste non certifié : publication & écoute gratuite autorisées, certification requise pour vendre.
              </span>
              {onOpenVerification && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVerification();
                  }}
                  className="underline font-bold cursor-pointer"
                >
                  Demander la certification
                </button>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-purple-200/55">
              Limites tarifaires : {minTrackPrice} à {maxTrackPrice} {currencySymbol}.
            </p>
          )}
        </div>

        {/* Expandable Credits & Lyrics */}
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#A855F7] hover:underline cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {showAdvanced ? 'Masquer crédits & paroles' : 'Ajouter crédits musicaux, ayants droit & paroles'}
        </button>

        {showAdvanced && (
          <div className="space-y-3 rounded-2xl bg-[#0D081C] border border-[#241B40] p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={producer}
                onChange={(e) => setProducer(e.target.value)}
                placeholder="Producteur"
                className="px-3 py-2 rounded-xl bg-[#130E24] border border-[#2C2050] text-xs text-white"
              />
              <input
                value={composer}
                onChange={(e) => setComposer(e.target.value)}
                placeholder="Compositeur"
                className="px-3 py-2 rounded-xl bg-[#130E24] border border-[#2C2050] text-xs text-white"
              />
              <input
                value={lyricist}
                onChange={(e) => setLyricist(e.target.value)}
                placeholder="Parolier / Auteur"
                className="px-3 py-2 rounded-xl bg-[#130E24] border border-[#2C2050] text-xs text-white"
              />
              <input
                value={rightsHolder}
                onChange={(e) => setRightsHolder(e.target.value)}
                placeholder="Ayant droit / Éditeur"
                className="px-3 py-2 rounded-xl bg-[#130E24] border border-[#2C2050] text-xs text-white"
              />
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Label (optionnel)"
                className="px-3 py-2 rounded-xl bg-[#130E24] border border-[#2C2050] text-xs text-white"
              />
              <input
                value={isrc}
                onChange={(e) => setIsrc(e.target.value)}
                placeholder="Code ISRC (optionnel)"
                className="px-3 py-2 rounded-xl bg-[#130E24] border border-[#2C2050] text-xs text-white font-mono"
              />
            </div>
            <textarea
              rows={2}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="Paroles (une ligne par phrase, optionnel)..."
              className="w-full px-3 py-2 rounded-xl bg-[#130E24] border border-[#2C2050] text-xs text-white resize-none"
            />
          </div>
        )}

        {/* Mandatory copyright & moderation declaration */}
        <button
          type="button"
          onClick={() => setRightsDeclared((v) => !v)}
          className={`w-full flex items-start gap-2.5 p-3 rounded-2xl border text-left text-xs transition-colors cursor-pointer ${
            rightsDeclared
              ? 'bg-[#1DB954]/10 border-[#1DB954]/40 text-emerald-100'
              : 'bg-[#0D081C] border-[#2C2050] text-purple-200/75'
          }`}
        >
          {rightsDeclared ? (
            <CheckSquare className="w-4 h-4 text-[#1DB954] shrink-0 mt-0.5" />
          ) : (
            <Square className="w-4 h-4 text-purple-200/50 shrink-0 mt-0.5" />
          )}
          <span>
            <strong className="text-white inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1DB954]" />
              Contrôle des droits d’auteur :
            </strong>{' '}
            Je certifie détenir les droits d’exploitation ou autorisations nécessaires sur cette œuvre et j’accepte la modération Sonora.
          </span>
        </button>

        {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-purple-200/70 hover:text-white cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={submitting || limitReached}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full btn-sunset text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {submitting ? 'Publication…' : 'Publier gratuitement'}
          </button>
        </div>
      </form>
    </div>
  );
};
