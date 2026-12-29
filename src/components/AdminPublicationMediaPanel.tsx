import React, { useMemo, useState } from 'react';
import {
  Archive,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileCheck2,
  History,
  Image as ImageIcon,
  Layers,
  Lock,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdCampaign,
  AdminPublication,
  AdminPublicationStatus,
  AdminPublicationType,
  SonoraAsset,
  SponsorAd,
  SponsorMediaItem,
  SponsorMediaKind,
  SponsorMediaStatus,
} from '../types';
import { computeCampaignStats } from '../utils/adScheduler';
import { formatMoney } from '../utils/mediaStorage';

interface AdminPublicationMediaPanelProps {
  actorEmail: string;
  currencySymbol: string;
  publications: AdminPublication[];
  sponsorMediaItems: SponsorMediaItem[];
  sponsors: SponsorAd[];
  sonoraAssets: SonoraAsset[];
  adCampaigns: AdCampaign[];
  onSavePublication: (pub: Omit<AdminPublication, 'updatedAt'>) => Promise<void>;
  onDeletePublication: (id: string) => Promise<void>;
  onSaveSponsorMedia: (item: Omit<SponsorMediaItem, 'updatedAt'>) => Promise<void>;
  onDeleteSponsorMedia: (id: string) => Promise<void>;
  onUpdateCampaign: (campaignId: string, patch: Partial<AdCampaign>) => Promise<void>;
  onOpenAdsManager: () => void;
}

const PUB_TYPE_LABELS: Record<AdminPublicationType, string> = {
  official_announcement: 'Annonce officielle',
  photo: 'Photographie',
  promo_video: 'Vidéo promotionnelle',
  artist_spotlight: 'Présentation d’artiste',
  contest_announcement: 'Annonce de concours',
  event: 'Événement',
  important_info: 'Information importante',
  partner_presentation: 'Présentation de partenaire',
  promo_campaign: 'Campagne promotionnelle',
};

const PUB_STATUS_META: Record<
  AdminPublicationStatus,
  { label: string; badge: string }
> = {
  DRAFT: { label: 'Brouillon', badge: 'bg-zinc-800 text-zinc-200 border-zinc-600' },
  PENDING_APPROVAL: {
    label: 'En attente de validation',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
  },
  SCHEDULED: { label: 'Programmé', badge: 'bg-sky-500/20 text-sky-200 border-sky-400/50' },
  PUBLISHED: { label: 'Publié', badge: 'bg-[#1DB954]/20 text-[#86efac] border-[#1DB954]/60' },
  PAUSED: { label: 'En pause', badge: 'bg-orange-500/20 text-orange-200 border-orange-400/50' },
  ARCHIVED: { label: 'Archivé', badge: 'bg-purple-950/60 text-purple-200/70 border-purple-700/50' },
};

const MEDIA_KIND_LABELS: Record<SponsorMediaKind, string> = {
  logo: 'Logo sponsor',
  image: 'Image promotionnelle',
  video: 'Vidéo sponsor',
  banner: 'Bannière',
};

const SPONSOR_STATUS_LABELS: Record<SponsorMediaStatus, string> = {
  draft: 'Brouillon',
  pending_approval: 'En attente',
  approved: 'Approuvé',
  published: 'Publié',
  archived: 'Archivé',
};

const PLACEMENT_OPTIONS = [
  { id: 'home_top_banner', label: 'Bannière Accueil Principale' },
  { id: 'app_launch_fullscreen', label: 'Ouverture Plein Écran' },
  { id: 'discovery_feed', label: 'Flux Découverte' },
  { id: 'artist_spotlight_slot', label: 'Vitrine Artiste' },
  { id: 'album_sponsored_card', label: 'Carte Album Sponsorisé' },
];

export const AdminPublicationMediaPanel: React.FC<AdminPublicationMediaPanelProps> = ({
  actorEmail,
  currencySymbol,
  publications,
  sponsorMediaItems,
  sponsors,
  sonoraAssets,
  adCampaigns,
  onSavePublication,
  onDeletePublication,
  onSaveSponsorMedia,
  onDeleteSponsorMedia,
  onUpdateCampaign,
  onOpenAdsManager,
}) => {
  const [subTab, setSubTab] = useState<'publications' | 'sponsor_media' | 'campaigns'>('publications');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewPub, setPreviewPub] = useState<AdminPublication | null>(null);

  // Admin Publication Form
  const [editingPubId, setEditingPubId] = useState<string | null>(null);
  const [pubTitle, setPubTitle] = useState('');
  const [pubDesc, setPubDesc] = useState('');
  const [pubType, setPubType] = useState<AdminPublicationType>('official_announcement');
  const [pubCategory, setPubCategory] = useState('Actualités Sonora');
  const [pubScheduledFor, setPubScheduledFor] = useState('');
  const [pubCtaLabel, setPubCtaLabel] = useState('');
  const [pubTargetUrl, setPubTargetUrl] = useState('');
  const [pubAssetIds, setPubAssetIds] = useState<string[]>([]);
  const [pubStatus, setPubStatus] = useState<AdminPublicationStatus>('DRAFT');

  // Sponsor Media Form
  const [smSponsorId, setSmSponsorId] = useState(sponsors[0]?.id || '');
  const [smTitle, setSmTitle] = useState('');
  const [smKind, setSmKind] = useState<SponsorMediaKind>('banner');
  const [smAssetId, setSmAssetId] = useState('');
  const [smContractRef, setSmContractRef] = useState('');
  const [smLinkedEvent, setSmLinkedEvent] = useState('');
  const [smRightsNote, setSmRightsNote] = useState('');
  const [smRightsVerified, setSmRightsVerified] = useState(false);

  const assetMap = useMemo(
    () => new Map(sonoraAssets.map((a) => [a.id, a])),
    [sonoraAssets]
  );

  const resetPubForm = () => {
    setEditingPubId(null);
    setPubTitle('');
    setPubDesc('');
    setPubType('official_announcement');
    setPubCategory('Actualités Sonora');
    setPubScheduledFor('');
    setPubCtaLabel('');
    setPubTargetUrl('');
    setPubAssetIds([]);
    setPubStatus('DRAFT');
  };

  const handleLoadPubForEdit = (pub: AdminPublication) => {
    setEditingPubId(pub.id);
    setPubTitle(pub.title);
    setPubDesc(pub.description);
    setPubType(pub.type);
    setPubCategory(pub.category);
    setPubScheduledFor(pub.scheduledFor || '');
    setPubCtaLabel(pub.ctaLabel || '');
    setPubTargetUrl(pub.targetUrl || '');
    setPubAssetIds(pub.mediaAssetIds || []);
    setPubStatus(pub.status);
  };

  const handleSubmitPub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubTitle.trim()) return;
    const id = editingPubId || `pub_${Date.now()}`;
    const existing = publications.find((p) => p.id === id);
    const firstAsset = pubAssetIds.length > 0 ? assetMap.get(pubAssetIds[0]) : undefined;
    setBusyId(id);
    try {
      await onSavePublication({
        id,
        title: pubTitle.trim().slice(0, 160),
        description: pubDesc.trim().slice(0, 2000),
        type: pubType,
        category: pubCategory.trim().slice(0, 80) || 'Actualités Sonora',
        mediaAssetIds: pubAssetIds.slice(0, 12),
        ...(firstAsset?.previewDataUrl ? { previewDataUrl: firstAsset.previewDataUrl } : {}),
        ...(pubCtaLabel.trim() ? { ctaLabel: pubCtaLabel.trim().slice(0, 60) } : {}),
        ...(pubTargetUrl.trim() ? { targetUrl: pubTargetUrl.trim().slice(0, 500) } : {}),
        ...(pubScheduledFor ? { scheduledFor: pubScheduledFor } : {}),
        authorEmail: existing?.authorEmail || actorEmail,
        status: pubScheduledFor && pubStatus === 'DRAFT' ? 'SCHEDULED' : pubStatus,
        version: existing ? existing.version + 1 : 1,
        createdAt: existing?.createdAt || new Date().toISOString(),
      });
      resetPubForm();
    } finally {
      setBusyId(null);
    }
  };

  const handleTransitionPubStatus = async (pub: AdminPublication, next: AdminPublicationStatus) => {
    setBusyId(pub.id);
    try {
      await onSavePublication({
        ...pub,
        status: next,
        version: pub.version + 1,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitSponsorMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenSponsor = sponsors.find((s) => s.id === smSponsorId) || sponsors[0];
    if (!chosenSponsor || !smTitle.trim()) return;
    const id = `sm_${Date.now()}`;
    const linkedAsset = smAssetId ? assetMap.get(smAssetId) : undefined;
    setBusyId(id);
    try {
      await onSaveSponsorMedia({
        id,
        sponsorId: chosenSponsor.id,
        sponsorName: chosenSponsor.sponsorName,
        title: smTitle.trim().slice(0, 140),
        mediaKind: smKind,
        ...(smAssetId ? { assetId: smAssetId } : {}),
        ...(linkedAsset?.previewDataUrl
          ? { previewDataUrl: linkedAsset.previewDataUrl }
          : chosenSponsor.imageDataUrl
            ? { previewDataUrl: chosenSponsor.imageDataUrl }
            : {}),
        ...(smContractRef.trim() ? { contractRef: smContractRef.trim().slice(0, 120) } : {}),
        ...(smLinkedEvent.trim() ? { linkedEventOrCampaign: smLinkedEvent.trim().slice(0, 180) } : {}),
        ...(smRightsNote.trim() ? { usageRightsNote: smRightsNote.trim().slice(0, 600) } : {}),
        rightsVerified: smRightsVerified,
        status: 'pending_approval',
        version: 1,
        versionHistory: [
          {
            version: 1,
            at: new Date().toISOString(),
            actorEmail,
            note: 'Création du média sponsor et liaison au catalogue officiel.',
          },
        ],
        updatedByEmail: actorEmail,
      });
      setSmTitle('');
      setSmAssetId('');
      setSmContractRef('');
      setSmLinkedEvent('');
      setSmRightsNote('');
      setSmRightsVerified(false);
    } finally {
      setBusyId(null);
    }
  };

  const handleSponsorMediaStatus = async (item: SponsorMediaItem, status: SponsorMediaStatus) => {
    if (status === 'published' && !item.rightsVerified) return;
    setBusyId(item.id);
    try {
      const nextVersion = item.version + 1;
      await onSaveSponsorMedia({
        ...item,
        status,
        version: nextVersion,
        versionHistory: [
          {
            version: nextVersion,
            at: new Date().toISOString(),
            actorEmail,
            note: `Statut changé vers « ${SPONSOR_STATUS_LABELS[status]} ».`,
          },
          ...(item.versionHistory || []),
        ].slice(0, 50),
        updatedByEmail: actorEmail,
      });
    } finally {
      setBusyId(null);
    }
  };

  const toggleAssetSelection = (assetId: string) => {
    setPubAssetIds((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId].slice(0, 12)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <div className="sonora-panel-framed p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-black">
            <Sparkles className="w-3.5 h-3.5" />
            SON-ADMIN-PUBLICATION-004 · En attente de validation du fondateur
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">
            Publications Officielles, Médias Sponsors & Campagnes
          </h2>
          <p className="text-xs text-purple-200/75 leading-relaxed">
            Connecté directement à la bibliothèque centrale des médias (
            <strong>{sonoraAssets.length}</strong> ressources), aux sponsors existants (
            <strong>{sponsors.length}</strong>) et aux campagnes publicitaires (
            <strong>{adCampaigns.length}</strong>). Les vidéos promotionnelles officielles ne
            modifient pas les publications musicales ordinaires centrées sur l’audio.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'publications', label: `Publications (${publications.length})`, icon: Megaphone },
            { id: 'sponsor_media', label: `Médias Sponsors (${sponsorMediaItems.length})`, icon: ShieldCheck },
            { id: 'campaigns', label: `Campagnes & KPIs (${adCampaigns.length})`, icon: Layers },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={
                  active
                    ? 'btn-spotify !min-h-[44px] !px-5 !text-xs'
                    : 'btn-studio !min-h-[44px] !px-5 !text-xs'
                }
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: SONORA_ADMIN_PUBLICATION */}
      {subTab === 'publications' && (
        <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-5">
          <form onSubmit={handleSubmitPub} className="sonora-panel-framed p-5 space-y-3.5 h-fit">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#1DB954]" />
                {editingPubId ? 'Modifier la publication' : 'Nouvelle publication officielle'}
              </h3>
              {editingPubId && (
                <button
                  type="button"
                  onClick={resetPubForm}
                  className="text-xs font-bold text-purple-200/70 hover:text-white cursor-pointer"
                >
                  Annuler
                </button>
              )}
            </div>

            <input
              required
              value={pubTitle}
              onChange={(e) => setPubTitle(e.target.value)}
              placeholder="Titre officiel *"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] focus:border-[#1DB954] outline-none text-sm text-white"
            />
            <textarea
              rows={3}
              required
              value={pubDesc}
              onChange={(e) => setPubDesc(e.target.value)}
              placeholder="Description complète de la publication *"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] focus:border-[#1DB954] outline-none text-sm text-white"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={pubType}
                onChange={(e) => setPubType(e.target.value as AdminPublicationType)}
                className="px-3 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs font-bold text-white"
              >
                {Object.entries(PUB_TYPE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
              <input
                value={pubCategory}
                onChange={(e) => setPubCategory(e.target.value)}
                placeholder="Catégorie"
                className="px-3 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1 text-[11px] font-bold text-purple-200/70">
                <span className="flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5 text-[#1DB954]" /> Programmation (opt.)
                </span>
                <input
                  type="datetime-local"
                  value={pubScheduledFor}
                  onChange={(e) => setPubScheduledFor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                />
              </label>
              <label className="space-y-1 text-[11px] font-bold text-purple-200/70">
                <span>Statut initial</span>
                <select
                  value={pubStatus}
                  onChange={(e) => setPubStatus(e.target.value as AdminPublicationStatus)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs font-bold text-white"
                >
                  {Object.entries(PUB_STATUS_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={pubCtaLabel}
                onChange={(e) => setPubCtaLabel(e.target.value)}
                placeholder="Bouton (ex: Voir plus)"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
              />
              <input
                value={pubTargetUrl}
                onChange={(e) => setPubTargetUrl(e.target.value)}
                placeholder="Lien https:// (optionnel)"
                className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
              />
            </div>

            {/* Link central assets */}
            <div className="space-y-2">
              <p className="text-[11px] font-black text-purple-200/80 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#A855F7]" />
                Ressources liées depuis la Bibliothèque Médias ({pubAssetIds.length})
              </p>
              {sonoraAssets.length === 0 ? (
                <p className="text-[11px] text-purple-200/50 bg-black/30 rounded-xl p-3 border border-[#2C2050]">
                  Aucun média enregistré pour le moment dans « Studio & Médias ».
                </p>
              ) : (
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {sonoraAssets.map((a) => {
                    const checked = pubAssetIds.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => toggleAssetSelection(a.id)}
                        className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left cursor-pointer transition-all ${
                          checked
                            ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                            : 'bg-black/30 border-[#2C2050] text-purple-100/80 hover:border-purple-400/50'
                        }`}
                      >
                        {a.previewDataUrl ? (
                          <img
                            src={a.previewDataUrl}
                            alt={a.title}
                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-[#1A1333] flex items-center justify-center shrink-0">
                            <ImageIcon className="w-4 h-4 text-purple-300" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold truncate">{a.title}</p>
                          <p className="text-[10px] text-purple-200/60 truncate">
                            {a.category} · v{a.version}
                          </p>
                        </div>
                        {checked && <CheckCircle2 className="w-4 h-4 text-[#1DB954] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busyId !== null}
              className="btn-spotify w-full"
            >
              <Send className="w-4 h-4" />
              {editingPubId ? 'Enregistrer la nouvelle version' : 'Enregistrer la publication'}
            </button>
          </form>

          {/* List of publications */}
          <div className="space-y-3">
            {publications.length === 0 ? (
              <div className="sonora-panel-framed p-8 text-center text-sm text-purple-200/65">
                Aucune publication officielle enregistrée. Créez votre première annonce, photo,
                vidéo promotionnelle ou présentation d’artiste à gauche.
              </div>
            ) : (
              publications.map((pub) => {
                const st = PUB_STATUS_META[pub.status];
                return (
                  <article key={pub.id} className="sonora-card-framed p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {pub.previewDataUrl ? (
                          <img
                            src={pub.previewDataUrl}
                            alt={pub.title}
                            className="w-20 h-16 rounded-xl object-cover border border-[#3B266D] shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-16 rounded-xl bg-black/40 border border-[#2C2050] flex items-center justify-center shrink-0">
                            <Megaphone className="w-5 h-5 text-[#1DB954]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-base font-black text-white">{pub.title}</h4>
                            <span
                              className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${st.badge}`}
                            >
                              {st.label}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-purple-100">
                              {PUB_TYPE_LABELS[pub.type]}
                            </span>
                          </div>
                          <p className="text-xs text-purple-100/80 line-clamp-2">
                            {pub.description}
                          </p>
                          <p className="text-[11px] text-purple-200/55">
                            Catégorie : {pub.category} · v{pub.version} · {pub.mediaAssetIds.length}{' '}
                            média(s) · Auteur : {pub.authorEmail}
                            {pub.scheduledFor ? ` · Programmé : ${pub.scheduledFor}` : ''}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewPub(pub)}
                          className="btn-studio !min-h-[38px] !px-3.5 !py-1.5 !text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" /> Aperçu
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadPubForEdit(pub)}
                          className="btn-studio !min-h-[38px] !px-3.5 !py-1.5 !text-xs"
                        >
                          Modifier
                        </button>
                        {pub.status !== 'PUBLISHED' && (
                          <button
                            type="button"
                            disabled={busyId === pub.id}
                            onClick={() => handleTransitionPubStatus(pub, 'PUBLISHED')}
                            className="btn-spotify !min-h-[38px] !px-4 !py-1.5 !text-xs"
                          >
                            <PlayCircle className="w-3.5 h-3.5" /> Publier
                          </button>
                        )}
                        {pub.status === 'PUBLISHED' && (
                          <button
                            type="button"
                            disabled={busyId === pub.id}
                            onClick={() => handleTransitionPubStatus(pub, 'PAUSED')}
                            className="btn-studio !min-h-[38px] !px-3.5 !py-1.5 !text-xs"
                          >
                            <PauseCircle className="w-3.5 h-3.5" /> Pause
                          </button>
                        )}
                        {pub.status !== 'ARCHIVED' && (
                          <button
                            type="button"
                            disabled={busyId === pub.id}
                            onClick={() => handleTransitionPubStatus(pub, 'ARCHIVED')}
                            className="btn-studio !min-h-[38px] !px-3.5 !py-1.5 !text-xs"
                          >
                            <Archive className="w-3.5 h-3.5" /> Archiver
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePublication(pub.id)}
                        className="w-9 h-9 rounded-full border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SONORA_SPONSOR_MEDIA_MANAGER */}
      {subTab === 'sponsor_media' && (
        <div className="grid grid-cols-1 xl:grid-cols-[400px_1fr] gap-5">
          <form onSubmit={handleSubmitSponsorMedia} className="sonora-panel-framed p-5 space-y-3.5 h-fit">
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#1DB954]" />
              Associer un média à un sponsor existant
            </h3>
            {sponsors.length === 0 ? (
              <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-400/40 rounded-xl p-3">
                Créez d’abord un sponsor dans l’onglet « Sponsors » : ce module complète le système
                existant sans créer de doublon.
              </p>
            ) : (
              <>
                <select
                  value={smSponsorId}
                  onChange={(e) => setSmSponsorId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs font-bold text-white"
                >
                  {sponsors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.sponsorName} — {s.title}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={smTitle}
                  onChange={(e) => setSmTitle(e.target.value)}
                  placeholder="Titre du média sponsor *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-sm text-white"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={smKind}
                    onChange={(e) => setSmKind(e.target.value as SponsorMediaKind)}
                    className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs font-bold text-white"
                  >
                    {Object.entries(MEDIA_KIND_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  <select
                    value={smAssetId}
                    onChange={(e) => setSmAssetId(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                  >
                    <option value="">Média Bibliothèque (opt.)</option>
                    {sonoraAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title} (v{a.version})
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  value={smContractRef}
                  onChange={(e) => setSmContractRef(e.target.value)}
                  placeholder="Référence contrat / partenariat"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                />
                <input
                  value={smLinkedEvent}
                  onChange={(e) => setSmLinkedEvent(e.target.value)}
                  placeholder="Événement ou campagne associée"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                />
                <textarea
                  rows={2}
                  value={smRightsNote}
                  onChange={(e) => setSmRightsNote(e.target.value)}
                  placeholder="Conditions & droits d’utilisation"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                />
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-black/35 border border-[#2C2050] text-xs text-purple-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={smRightsVerified}
                    onChange={(e) => setSmRightsVerified(e.target.checked)}
                    className="mt-0.5 accent-[#1DB954]"
                  />
                  <span>
                    <strong>Droits vérifiés</strong> : j’atteste que les droits d’usage de ce logo
                    ou média sponsor sont validés (obligatoire avant publication).
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={busyId !== null}
                  className="btn-spotify w-full"
                >
                  <Plus className="w-4 h-4" /> Enregistrer le média sponsor
                </button>
              </>
            )}
          </form>

          <div className="space-y-3">
            {sponsorMediaItems.length === 0 ? (
              <div className="sonora-panel-framed p-8 text-center text-sm text-purple-200/65">
                Aucun média sponsor lié pour le moment.
              </div>
            ) : (
              sponsorMediaItems.map((item) => (
                <article key={item.id} className="sonora-card-framed p-5 space-y-3">
                  <div className="flex flex-wrap items-start gap-3">
                    {item.previewDataUrl ? (
                      <img
                        src={item.previewDataUrl}
                        alt={item.title}
                        className="w-16 h-16 rounded-xl object-cover border border-[#3B266D] shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-black/40 border border-[#2C2050] flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5 text-[#1DB954]" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-black text-white">{item.title}</h4>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white/10 text-purple-100">
                          {MEDIA_KIND_LABELS[item.mediaKind]}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                            item.status === 'published'
                              ? 'bg-[#1DB954]/20 text-[#86efac] border-[#1DB954]/60'
                              : 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                          }`}
                        >
                          {SPONSOR_STATUS_LABELS[item.status]} · v{item.version}
                        </span>
                      </div>
                      <p className="text-xs text-purple-100/80">
                        Sponsor : <strong>{item.sponsorName}</strong>
                        {item.contractRef ? ` · Contrat : ${item.contractRef}` : ''}
                        {item.linkedEventOrCampaign ? ` · Lié à : ${item.linkedEventOrCampaign}` : ''}
                      </p>
                      <p className="text-[11px] text-purple-200/65 flex items-center gap-1.5">
                        {item.rightsVerified ? (
                          <span className="text-[#86efac] font-bold">✓ Droits vérifiés</span>
                        ) : (
                          <span className="text-amber-300 font-bold">⚠ Droits à vérifier avant publication</span>
                        )}
                        {item.usageRightsNote ? ` — ${item.usageRightsNote}` : ''}
                      </p>
                    </div>
                  </div>

                  {item.versionHistory?.length > 0 && (
                    <div className="flex items-center gap-2 text-[11px] text-purple-200/55 bg-black/30 rounded-xl px-3 py-2">
                      <History className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        Dernière version v{item.versionHistory[0].version} : {item.versionHistory[0].note}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <div className="flex flex-wrap gap-2">
                      {!item.rightsVerified && (
                        <button
                          type="button"
                          onClick={() =>
                            onSaveSponsorMedia({
                              ...item,
                              rightsVerified: true,
                              version: item.version + 1,
                              versionHistory: [
                                {
                                  version: item.version + 1,
                                  at: new Date().toISOString(),
                                  actorEmail,
                                  note: 'Droits d’utilisation vérifiés par l’administrateur.',
                                },
                                ...(item.versionHistory || []),
                              ].slice(0, 50),
                              updatedByEmail: actorEmail,
                            })
                          }
                          className="btn-studio !min-h-[38px] !px-3.5 !py-1.5 !text-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1DB954]" /> Valider les droits
                        </button>
                      )}
                      {item.status !== 'approved' && item.status !== 'published' && (
                        <button
                          type="button"
                          onClick={() => handleSponsorMediaStatus(item, 'approved')}
                          className="btn-studio !min-h-[38px] !px-3.5 !py-1.5 !text-xs"
                        >
                          Approuver
                        </button>
                      )}
                      {item.status !== 'published' && (
                        <button
                          type="button"
                          disabled={!item.rightsVerified}
                          title={!item.rightsVerified ? 'Vérifiez d’abord les droits.' : undefined}
                          onClick={() => handleSponsorMediaStatus(item, 'published')}
                          className="btn-spotify !min-h-[38px] !px-4 !py-1.5 !text-xs disabled:opacity-40"
                        >
                          Publier
                        </button>
                      )}
                      {item.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => handleSponsorMediaStatus(item, 'archived')}
                          className="btn-studio !min-h-[38px] !px-3.5 !py-1.5 !text-xs"
                        >
                          Archiver
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSponsorMedia(item.id)}
                      className="w-9 h-9 rounded-full border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SONORA_AD_CAMPAIGN_MANAGER (Real KPIs & Asset Bridge) */}
      {subTab === 'campaigns' && (
        <div className="space-y-4">
          <div className="sonora-panel-framed p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-purple-100">
              <Lock className="w-4 h-4 text-[#1DB954] shrink-0" />
              <span>
                <strong>Confidentialité garantie :</strong> aucune donnée personnelle des
                utilisateurs n’est transmise aux annonceurs. Les chiffres ci-dessous proviennent
                uniquement des événements réels enregistrés.
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenAdsManager}
              className="btn-violet !min-h-[40px] !px-4 !text-xs"
            >
              Ouvrir le Gestionnaire Publicité complet
            </button>
          </div>

          {adCampaigns.length === 0 ? (
            <div className="sonora-panel-framed p-8 text-center text-sm text-purple-200/65">
              Aucune campagne publicitaire enregistrée.
            </div>
          ) : (
            <div className="space-y-3">
              {adCampaigns.map((camp) => {
                const stats = computeCampaignStats(camp);
                const remainingBudget = Math.max(0, (camp.budget || 0) - stats.spentAmount);
                return (
                  <article key={camp.id} className="sonora-card-framed p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h4 className="text-base font-black text-white">
                          {camp.title}{' '}
                          <span className="text-xs font-bold text-purple-200/60">
                            · {camp.advertiserName}
                          </span>
                        </h4>
                        <p className="text-[11px] font-mono text-purple-200/60">
                          campaign_id: {camp.id} · Du {camp.startDate} au {camp.endDate} · Statut :{' '}
                          <strong className="text-white">{camp.status}</strong>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {camp.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCampaign(camp.id, {
                                status: 'paused',
                                campaignHistory: [
                                  {
                                    at: new Date().toISOString(),
                                    actorEmail,
                                    action: 'Campagne mise en pause',
                                  },
                                  ...(camp.campaignHistory || []),
                                ].slice(0, 60),
                              })
                            }
                            className="btn-studio !min-h-[36px] !px-3.5 !py-1 !text-xs"
                          >
                            <PauseCircle className="w-3.5 h-3.5" /> Pause
                          </button>
                        ) : (
                          camp.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateCampaign(camp.id, {
                                  status: 'active',
                                  campaignHistory: [
                                    {
                                      at: new Date().toISOString(),
                                      actorEmail,
                                      action: 'Campagne activée',
                                    },
                                    ...(camp.campaignHistory || []),
                                  ].slice(0, 60),
                                })
                              }
                              className="btn-spotify !min-h-[36px] !px-3.5 !py-1 !text-xs"
                            >
                              <PlayCircle className="w-3.5 h-3.5" /> Activer
                            </button>
                          )
                        )}
                        {camp.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCampaign(camp.id, {
                                status: 'completed',
                                campaignHistory: [
                                  {
                                    at: new Date().toISOString(),
                                    actorEmail,
                                    action: 'Campagne clôturée',
                                  },
                                  ...(camp.campaignHistory || []),
                                ].slice(0, 60),
                              })
                            }
                            className="btn-studio !min-h-[36px] !px-3.5 !py-1 !text-xs"
                          >
                            Terminer
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Real KPIs */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                      {[
                        { label: 'Impressions', value: stats.impressions.toLocaleString('fr-FR') },
                        { label: 'Clics', value: stats.clicks.toLocaleString('fr-FR') },
                        { label: 'Budget', value: formatMoney(camp.budget || 0, currencySymbol) },
                        { label: 'Dépensé', value: formatMoney(stats.spentAmount, currencySymbol) },
                        { label: 'Restant', value: formatMoney(remainingBudget, currencySymbol) },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-xl bg-black/40 border border-[#2C2050] py-2.5 px-2"
                        >
                          <p className="text-[10px] font-bold text-purple-200/60">{kpi.label}</p>
                          <p className="text-sm font-mono font-black text-white tabular-nums mt-0.5">
                            {kpi.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Asset & Placement links */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <select
                        value={camp.creativeAssetId || ''}
                        onChange={(e) =>
                          onUpdateCampaign(camp.id, {
                            creativeAssetId: e.target.value || undefined,
                            campaignHistory: [
                              {
                                at: new Date().toISOString(),
                                actorEmail,
                                action: 'Créatif Bibliothèque mis à jour',
                                note: e.target.value || 'Retiré',
                              },
                              ...(camp.campaignHistory || []),
                            ].slice(0, 60),
                          })
                        }
                        className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                      >
                        <option value="">creative_asset_id : Aucun média lié</option>
                        {sonoraAssets.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.title} ({a.id})
                          </option>
                        ))}
                      </select>
                      <select
                        value={camp.placementId || ''}
                        onChange={(e) =>
                          onUpdateCampaign(camp.id, {
                            placementId: e.target.value || undefined,
                            campaignHistory: [
                              {
                                at: new Date().toISOString(),
                                actorEmail,
                                action: 'Emplacement mis à jour',
                                note: e.target.value || 'Non défini',
                              },
                              ...(camp.campaignHistory || []),
                            ].slice(0, 60),
                          })
                        }
                        className="px-3 py-2 rounded-xl bg-[#0D081C] border-2 border-[#2F2358] text-xs text-white"
                      >
                        <option value="">placement_id : Par défaut ({camp.format})</option>
                        {PLACEMENT_OPTIONS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label} ({p.id})
                          </option>
                        ))}
                      </select>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {previewPub && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg sonora-panel-framed p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setPreviewPub(null)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center absolute top-4 right-4 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-black uppercase tracking-wider text-[#1DB954]">
              Aperçu · {PUB_TYPE_LABELS[previewPub.type]}
            </span>
            {previewPub.previewDataUrl && (
              <img
                src={previewPub.previewDataUrl}
                alt={previewPub.title}
                className="w-full h-52 rounded-2xl object-cover border border-[#3B266D]"
              />
            )}
            <h3 className="text-xl font-black text-white">{previewPub.title}</h3>
            <p className="text-sm text-purple-100/85 leading-relaxed whitespace-pre-wrap">
              {previewPub.description}
            </p>
            <div className="flex items-center justify-between pt-2 text-[11px] text-purple-200/60">
              <span>{previewPub.category}</span>
              <span>Statut : {PUB_STATUS_META[previewPub.status].label}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
