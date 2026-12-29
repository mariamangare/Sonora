import React, { useState } from 'react';
import { BadgeCheck, CheckCircle2, ImagePlus, ShieldCheck, X } from 'lucide-react';
import { ArtistVerification, MusicStyle } from '../types';
import { compressImageToDataUrl } from '../utils/mediaStorage';

interface ArtistVerificationModalProps {
  isOpen: boolean;
  defaultStageName: string;
  userEmail: string;
  musicStyles: MusicStyle[];
  existingRequest?: ArtistVerification | null;
  onClose: () => void;
  onSubmit: (payload: {
    stageName: string;
    realName: string;
    contactPhone: string;
    country: string;
    primaryStyle: string;
    bio: string;
    socialLink: string;
    distributorName: string;
    rightsDeclaration: boolean;
    proofImagePreview?: string;
    agreedTerms: boolean;
  }) => Promise<void>;
}

export const ArtistVerificationModal: React.FC<ArtistVerificationModalProps> = ({
  isOpen,
  defaultStageName,
  userEmail,
  musicStyles,
  existingRequest,
  onClose,
  onSubmit,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [stageName, setStageName] = useState(defaultStageName);
  const [realName, setRealName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [country, setCountry] = useState('Côte d’Ivoire');
  const [primaryStyle, setPrimaryStyle] = useState(musicStyles[0]?.name || 'Afrobeats');
  const [bio, setBio] = useState('');
  const [socialLink, setSocialLink] = useState('');
  const [distributorName, setDistributorName] = useState('Indépendant / Sonora Direct');
  const [rightsDeclaration, setRightsDeclaration] = useState(false);
  const [proofPreview, setProofPreview] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 900, 0.72);
      setProofPreview(compressed);
    } catch {
      setError('Image justificative invalide.');
    }
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedTerms || !rightsDeclaration) {
      setError('Veuillez accepter la charte d’authenticité et confirmer vos droits de vente.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        stageName: stageName.trim(),
        realName: realName.trim(),
        contactPhone: contactPhone.trim(),
        country: country.trim(),
        primaryStyle,
        bio: bio.trim(),
        socialLink: socialLink.trim(),
        distributorName: distributorName.trim(),
        rightsDeclaration: true,
        proofImagePreview: proofPreview || undefined,
        agreedTerms: true,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la demande.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-[#121212] border border-zinc-800 rounded-2xl p-6 relative my-6 space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sky-500/15 flex items-center justify-center">
            <BadgeCheck className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Vérification Artiste Sonora</h2>
            <p className="text-xs text-zinc-400">
              Procédure officielle inspirée de Spotify for Artists · Badge vérifié bleu
            </p>
          </div>
        </div>

        {existingRequest?.status === 'pending' ? (
          <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
            <p className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Dossier en cours de vérification
            </p>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Votre demande pour <strong>{existingRequest.stageName}</strong> est en attente de validation par l’équipe d’administration Sonora. Vous recevrez une réponse dans votre messagerie interne.
            </p>
          </div>
        ) : (
          <form onSubmit={handleFinish} className="space-y-4">
            {/* Step indicator */}
            <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold">
              {[
                { n: 1, label: '1. Identité' },
                { n: 2, label: '2. Preuves & Liens' },
                { n: 3, label: '3. Validation' },
              ].map((s) => (
                <button
                  type="button"
                  key={s.n}
                  onClick={() => setStep(s.n as 1 | 2 | 3)}
                  className={`py-2 rounded-lg border cursor-pointer transition-colors ${
                    step === s.n
                      ? 'bg-[#1db954]/15 border-[#1db954] text-[#1db954]'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {step === 1 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-zinc-300 block mb-1">Nom de scène *</label>
                    <input
                      required
                      value={stageName}
                      onChange={(e) => setStageName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-300 block mb-1">Nom légal complet *</label>
                    <input
                      required
                      value={realName}
                      onChange={(e) => setRealName(e.target.value)}
                      placeholder="Nom & prénom officiels"
                      className="w-full px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-zinc-300 block mb-1">Téléphone vendeur *</label>
                    <input
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+225..."
                      className="w-full px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-300 block mb-1">Pays</label>
                    <input
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-300 block mb-1">Style musical principal</label>
                    <select
                      value={primaryStyle}
                      onChange={(e) => setPrimaryStyle(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
                    >
                      {musicStyles.map((st) => (
                        <option key={st.id} value={st.name}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-zinc-300 block mb-1">Biographie courte</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Présentez votre parcours artistique, vos sorties et votre public..."
                    className="w-full px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white resize-none"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-zinc-300 block mb-1">
                    Lien officiel (Instagram, TikTok, YouTube, Spotify…)
                  </label>
                  <input
                    value={socialLink}
                    onChange={(e) => setSocialLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-300 block mb-1">Distributeur / Label</label>
                  <input
                    value={distributorName}
                    onChange={(e) => setDistributorName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-300 block mb-1">
                    Justificatif d’identité ou capture prouvant la propriété de vos titres
                  </label>
                  <label className="flex items-center gap-3 p-3.5 rounded-xl border border-dashed border-zinc-700 hover:border-[#1db954] bg-zinc-950 cursor-pointer">
                    <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
                    <ImagePlus className="w-5 h-5 text-[#1db954] shrink-0" />
                    <span className="text-xs text-zinc-300">
                      {proofPreview
                        ? 'Justificatif importé — cliquer pour changer'
                        : 'Importer une capture d’écran / document (JPEG, PNG)'}
                    </span>
                  </label>
                  {proofPreview && (
                    <img
                      src={proofPreview}
                      alt="Justificatif"
                      className="mt-2 h-24 rounded-lg border border-zinc-800 object-cover"
                    />
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-xs text-zinc-300 space-y-1.5">
                  <p>
                    <strong className="text-white">Compte :</strong> {userEmail}
                  </p>
                  <p>
                    <strong className="text-white">Nom de scène :</strong> {stageName || '—'}
                  </p>
                  <p>
                    <strong className="text-white">Nom légal :</strong> {realName || '—'}
                  </p>
                  <p>
                    <strong className="text-white">Style :</strong> {primaryStyle} ({country})
                  </p>
                  <p>
                    <strong className="text-white">Lien :</strong> {socialLink || 'Non fourni'}
                  </p>
                </div>
                <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 accent-[#1db954]"
                  />
                  <span>
                    Je certifie être l’artiste officiel ou le représentant autorisé de ce catalogue et j’accepte la charte d’authenticité et de droits d’auteur de Sonora.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rightsDeclaration}
                    onChange={(e) => setRightsDeclaration(e.target.checked)}
                    className="mt-0.5 accent-[#1db954]"
                  />
                  <span>
                    Je confirme détenir les droits commerciaux requis pour la vente de téléchargements et j’accepte le contrôle de mes coordonnées vendeur.
                  </span>
                </label>
                <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                  <ShieldCheck className="w-4 h-4 text-[#1db954] shrink-0" />
                  <span>Vos documents sont uniquement consultables par l’équipe d’administration vérifiée.</span>
                </div>
              </div>
            )}

            {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

            <div className="flex items-center justify-between pt-2">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((step - 1) as 1 | 2 | 3)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Précédent
                </button>
              ) : (
                <span />
              )}
              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((step + 1) as 1 | 2 | 3)}
                  className="px-5 py-2.5 rounded-full bg-white text-black font-bold text-xs cursor-pointer"
                >
                  Étape suivante
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || !realName.trim() || !stageName.trim()}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  <BadgeCheck className="w-4 h-4" />
                  {submitting ? 'Envoi...' : 'Soumettre ma vérification'}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
