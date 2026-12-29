import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Send,
  Smartphone,
  Video,
} from 'lucide-react';
import {
  NetworkType,
  PaymentConfig,
  PaymentNetwork,
  PaymentRequest,
  SubscriptionPlan,
} from '../types';
import {
  compressImageToDataUrl,
  extractVideoPosterAndDuration,
  formatMoney,
  saveLocalVideoBlob,
} from '../utils/mediaStorage';
import { normalizePaymentRef } from '../utils/financeEngine';

interface CheckoutCatalogViewProps {
  plan: SubscriptionPlan;
  purchaseType?: 'subscription' | 'track_purchase';
  trackId?: string;
  trackTitle?: string;
  networks: PaymentNetwork[];
  paymentConfig: PaymentConfig;
  userEmail?: string;
  userName?: string;
  onBack: () => void;
  onSubmitProof: (payload: Omit<PaymentRequest, 'id' | 'userId' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onRequireAuth: () => void;
  isAuthenticated: boolean;
}

export const CheckoutCatalogView: React.FC<CheckoutCatalogViewProps> = ({
  plan,
  purchaseType = 'subscription',
  trackId,
  trackTitle,
  networks,
  paymentConfig,
  userEmail,
  userName,
  onBack,
  onSubmitProof,
  onRequireAuth,
  isAuthenticated,
}) => {
  const activeNetworks = useMemo(
    () =>
      [...networks]
        .filter((n) => n.isActive)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
    [networks]
  );

  const hasMobile = activeNetworks.some((n) => n.type === 'mobile');
  const hasBank = activeNetworks.some((n) => n.type === 'bank');

  const [networkTab, setNetworkTab] = useState<NetworkType>(hasMobile ? 'mobile' : 'bank');
  const filteredNetworks = activeNetworks.filter((n) => n.type === networkTab);
  const [selectedNetId, setSelectedNetId] = useState<string>(
    filteredNetworks[0]?.id || activeNetworks[0]?.id || ''
  );

  const selectedNetwork =
    activeNetworks.find((n) => n.id === selectedNetId) ||
    filteredNetworks[0] ||
    activeNetworks[0] ||
    null;

  const [copied, setCopied] = useState(false);
  const [senderPhone, setSenderPhone] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [declaredAmount, setDeclaredAmount] = useState<string>(String(plan.price));
  const [userNote, setUserNote] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  const normalizedRefPreview = normalizePaymentRef(referenceCode);
  const numericDeclaredAmount = Number(declaredAmount) || 0;
  const amountMismatch =
    declaredAmount.trim() !== '' && Math.round(numericDeclaredAmount) !== Math.round(plan.price);

  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [videoPoster, setVideoPoster] = useState('');
  const [videoName, setVideoName] = useState('');
  const [videoDurationSec, setVideoDurationSec] = useState(0);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [videoPreviewObjectUrl, setVideoPreviewObjectUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleTabChange = (type: NetworkType) => {
    setNetworkTab(type);
    const first = activeNetworks.find((n) => n.type === type);
    if (first) setSelectedNetId(first.id);
    setCopied(false);
  };

  const handleCopyNumber = async () => {
    if (!selectedNetwork) return;
    const text = selectedNetwork.accountNumber;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleScreenshotChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setScreenshotPreview(compressed);
      setScreenshotName(file.name.slice(0, 150));
    } catch {
      setError('Impossible de traiter cette capture d’écran. Essayez une image JPG ou PNG.');
    }
  };

  const handleVideoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      setVideoBlob(file);
      setVideoName(file.name.slice(0, 150));
      if (videoPreviewObjectUrl) URL.revokeObjectURL(videoPreviewObjectUrl);
      setVideoPreviewObjectUrl(URL.createObjectURL(file));
      const { posterDataUrl, durationSec } = await extractVideoPosterAndDuration(file);
      setVideoPoster(posterDataUrl);
      setVideoDurationSec(durationSec);
    } catch {
      setError('Impossible de charger la vidéo. Essayez un fichier MP4 ou WebM court.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    if (!selectedNetwork) {
      setError('Aucun réseau de paiement n’est actif pour le moment.');
      return;
    }
    if (paymentConfig.requireSenderPhone && senderPhone.trim().length < 6) {
      setError('Veuillez indiquer le numéro de téléphone ou compte ayant effectué le dépôt.');
      return;
    }
    if (paymentConfig.requireScreenshot && !screenshotPreview) {
      setError('Veuillez joindre la capture d’écran de validation du dépôt.');
      return;
    }
    if (paymentConfig.requireVideo && !videoBlob && !videoUrl.trim()) {
      setError('Veuillez ajouter une courte vidéo de validation (ou un lien vidéo).');
      return;
    }
    if (paymentConfig.requireReference && !referenceCode.trim()) {
      setError('Veuillez saisir la référence de la transaction.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const videoLocalKey = videoBlob ? `vid_${Date.now()}` : '';
      if (videoBlob && videoLocalKey) {
        await saveLocalVideoBlob(videoLocalKey, videoBlob);
      }

      if (numericDeclaredAmount <= 0 && plan.price > 0) {
        setError('Veuillez indiquer le montant réellement déposé.');
        setSubmitting(false);
        return;
      }

      await onSubmitProof({
        userEmail: userEmail || '',
        userName: userName || userEmail || 'Utilisateur Sonora',
        planId: plan.id,
        planName: plan.name,
        purchaseType,
        ...(trackId ? { trackId } : {}),
        ...(trackTitle ? { trackTitle } : {}),
        amount: plan.price,
        declaredAmount: Math.max(0, Math.round(numericDeclaredAmount || plan.price)),
        currencyName: paymentConfig.currencyName,
        currencySymbol: paymentConfig.currencySymbol,
        billingCycle: plan.billingCycle,
        networkId: selectedNetwork.id,
        networkName: selectedNetwork.name,
        networkType: selectedNetwork.type,
        recipientNumber: selectedNetwork.accountNumber,
        senderPhone: senderPhone.trim(),
        referenceCode: referenceCode.trim(),
        ...(normalizedRefPreview ? { normalizedRef: normalizedRefPreview } : {}),
        screenshotPreview,
        screenshotName,
        videoPoster,
        videoName,
        videoDurationSec,
        videoLocalKey,
        videoUrl: videoUrl.trim(),
        userNote: userNote.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erreur lors de la soumission de votre preuve.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-[#1db954]/15 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9 text-[#1db954]" />
        </div>
        <h1 className="text-3xl font-extrabold text-white">Preuve envoyée avec succès</h1>
        <p className="text-sm text-zinc-300 leading-relaxed">
          Votre demande pour{' '}
          <strong>
            {purchaseType === 'track_purchase' ? `l’achat du titre « ${trackTitle || plan.name} »` : `l’offre ${plan.name}`}
          </strong>{' '}
          ({formatMoney(plan.price, paymentConfig.currencySymbol)}) via{' '}
          <strong>{selectedNetwork?.name}</strong> a bien été transmise à l’équipe Sonora.{' '}
          {purchaseType === 'track_purchase'
            ? 'Dès validation, le titre sera ajouté à « Mes achats » et re-téléchargeable sans repayer.'
            : 'Dès validation, votre abonnement sera activé automatiquement.'}
        </p>
        <div className="pt-3 flex items-center justify-center gap-3">
          <button
            onClick={onBack}
            className="px-6 py-2.5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-sm cursor-pointer"
          >
            {purchaseType === 'track_purchase' ? 'Retour à ma bibliothèque' : 'Voir mes demandes d’abonnement'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-12 space-y-7">
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour aux abonnements
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-7 items-start">
        {/* Left: Catalog of payment numbers & instructions */}
        <div className="space-y-6">
          <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-3">
            <p className="text-xs font-medium text-[#1db954]">Catalogue de paiement officiel</p>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">
              {purchaseType === 'track_purchase'
                ? `Achat : ${trackTitle || plan.name}`
                : `Abonnement ${plan.name}`}
            </h1>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-3xl font-extrabold font-mono tabular-nums text-white">
                {new Intl.NumberFormat('fr-FR').format(plan.price)}
              </span>
              <span className="text-base font-semibold text-zinc-300">
                {paymentConfig.currencySymbol}
              </span>
              <span className="text-xs text-zinc-500">
                ({paymentConfig.currencyName})
              </span>
            </div>
          </div>

          {/* Network selector */}
          <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="text-base font-bold text-white">
                1. Choisissez le réseau et copiez le numéro
              </h2>
              <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg">
                {hasMobile && (
                  <button
                    type="button"
                    onClick={() => handleTabChange('mobile')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      networkTab === 'mobile'
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Mobile Money
                  </button>
                )}
                {hasBank && (
                  <button
                    type="button"
                    onClick={() => handleTabChange('bank')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      networkTab === 'bank'
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Banque
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredNetworks.map((net) => {
                const selected = selectedNetwork?.id === net.id;
                return (
                  <button
                    key={net.id}
                    type="button"
                    onClick={() => {
                      setSelectedNetId(net.id);
                      setCopied(false);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-zinc-800/80 border-[#1db954]'
                        : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <p className="text-sm font-bold text-white">{net.name}</p>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      {net.accountName || 'Compte officiel'}
                    </p>
                  </button>
                );
              })}
            </div>

            {selectedNetwork && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-400">
                      {selectedNetwork.type === 'mobile'
                        ? 'Numéro de dépôt Mobile Money'
                        : 'Numéro de compte / RIB bancaire'}
                    </p>
                    <p className="text-xl md:text-2xl font-mono font-bold tabular-nums text-white mt-1 break-all">
                      {selectedNetwork.accountNumber}
                    </p>
                    {selectedNetwork.accountName && (
                      <p className="text-xs text-zinc-400 mt-1">
                        Bénéficiaire : <span className="text-zinc-200">{selectedNetwork.accountName}</span>
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-sm transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Numéro copié
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copier le numéro
                    </>
                  )}
                </button>

                {selectedNetwork.instructions && (
                  <p className="text-xs text-zinc-400 leading-relaxed pt-1">
                    {selectedNetwork.instructions}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Steps */}
          <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-white">Instructions de validation</h3>
            <ol className="space-y-2.5 text-sm text-zinc-300 list-decimal list-inside">
              {(paymentConfig.instructionsSteps || []).map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Right: Proof Submission Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">2. Soumettre la preuve de dépôt</h2>
            <p className="text-xs text-zinc-400">
              Transmettez votre justificatif pour vérification et validation rapide par Sonora.
            </p>
          </div>

          {!isAuthenticated && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-3">
              <span>Connectez-vous pour envoyer votre justificatif.</span>
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-3 py-1.5 rounded-full bg-white text-black font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Connexion
              </button>
            </div>
          )}

          {/* Sender Phone */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 block">
              Numéro qui a fait le dépôt{' '}
              {paymentConfig.requireSenderPhone && <span className="text-[#1db954]">*</span>}
            </label>
            <input
              type="text"
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="Ex : +225 07 12 34 56 78"
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#1db954]"
            />
          </div>

          {/* Declared amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 block">
              Montant déposé ({paymentConfig.currencySymbol}) <span className="text-[#1db954]">*</span>
            </label>
            <input
              type="number"
              min={0}
              required
              value={declaredAmount}
              onChange={(e) => setDeclaredAmount(e.target.value)}
              placeholder={String(plan.price)}
              className={`w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border text-sm text-white font-mono tabular-nums placeholder:text-zinc-500 focus:outline-none ${
                amountMismatch
                  ? 'border-amber-500 focus:border-amber-400'
                  : 'border-zinc-800 focus:border-[#1db954]'
              }`}
            />
            {amountMismatch ? (
              <p className="text-[11px] text-amber-300">
                Attention : le montant déclaré ({formatMoney(numericDeclaredAmount, paymentConfig.currencySymbol)}) diffère du montant attendu ({formatMoney(plan.price, paymentConfig.currencySymbol)}). La demande sera signalée au vérificateur.
              </p>
            ) : (
              <p className="text-[11px] text-zinc-500">
                Montant attendu : {formatMoney(plan.price, paymentConfig.currencySymbol)}
              </p>
            )}
          </div>

          {/* Reference Code */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 block">
              Référence de transaction{' '}
              {paymentConfig.requireReference ? (
                <span className="text-[#1db954]">*</span>
              ) : (
                <span className="text-zinc-500">(recommandé pour vérification rapide)</span>
              )}
            </label>
            <input
              type="text"
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              placeholder="Ex : PP261226.1504.C9182"
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white font-mono placeholder:text-zinc-500 focus:outline-none focus:border-[#1db954]"
            />
            {normalizedRefPreview ? (
              <p className="text-[11px] text-zinc-400">
                Identifiant unique normalisé :{' '}
                <span className="font-mono text-[#1db954]">{normalizedRefPreview}</span> — chaque référence ne peut valider qu’une seule commande.
              </p>
            ) : (
              <p className="text-[11px] text-amber-300/80">
                Sans référence officielle, l’agent effectuera une vérification renforcée (une capture seule ne suffit pas).
              </p>
            )}
          </div>

          {/* Screenshot upload */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-300 block">
              Capture d’écran de validation du dépôt{' '}
              {paymentConfig.requireScreenshot && <span className="text-[#1db954]">*</span>}
            </label>
            <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-zinc-700 hover:border-[#1db954] rounded-xl p-4 bg-zinc-950 cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={handleScreenshotChange}
                className="hidden"
              />
              {screenshotPreview ? (
                <div className="w-full space-y-2">
                  <img
                    src={screenshotPreview}
                    alt="Aperçu capture dépôt"
                    className="w-full max-h-48 object-contain rounded-lg bg-black"
                  />
                  <p className="text-xs text-[#1db954] text-center truncate">{screenshotName}</p>
                </div>
              ) : (
                <>
                  <ImagePlus className="w-6 h-6 text-zinc-400" />
                  <span className="text-xs text-zinc-400">
                    Cliquez pour importer la capture d’écran (JPG, PNG)
                  </span>
                </>
              )}
            </label>
          </div>

          {/* Short Video upload */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-300 block">
              Courte vidéo justificative{' '}
              {paymentConfig.requireVideo ? (
                <span className="text-[#1db954]">*</span>
              ) : (
                <span className="text-zinc-500">(optionnel, peut être demandée si nécessaire)</span>
              )}
            </label>
            <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-zinc-700 hover:border-[#1db954] rounded-xl p-4 bg-zinc-950 cursor-pointer transition-colors">
              <input
                type="file"
                accept="video/*"
                onChange={handleVideoChange}
                className="hidden"
              />
              {videoPreviewObjectUrl ? (
                <div className="w-full space-y-2">
                  <video
                    src={videoPreviewObjectUrl}
                    controls
                    className="w-full max-h-44 rounded-lg bg-black"
                  />
                  <p className="text-xs text-[#1db954] text-center truncate">
                    {videoName} {videoDurationSec > 0 ? `· ${videoDurationSec}s` : ''}
                  </p>
                </div>
              ) : (
                <>
                  <Video className="w-6 h-6 text-zinc-400" />
                  <span className="text-xs text-zinc-400">
                    Importer une courte vidéo du reçu (MP4, WebM, MOV)
                  </span>
                </>
              )}
            </label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Ou collez un lien vidéo (optionnel)"
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#1db954]"
            />
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 block">
              Message pour l’équipe Sonora <span className="text-zinc-500">(optionnel)</span>
            </label>
            <textarea
              rows={2}
              value={userNote}
              onChange={(e) => setUserNote(e.target.value)}
              placeholder="Précision sur l’heure du dépôt ou le nom du titulaire..."
              className="w-full px-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#1db954] resize-none"
            />
          </div>

          {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Envoi en cours...' : 'Soumettre ma preuve de dépôt'}
          </button>
        </form>
      </div>
    </div>
  );
};
