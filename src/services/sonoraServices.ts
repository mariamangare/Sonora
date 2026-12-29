import { SonoraPermissionKey, SonoraPlatformRole } from '../types';

export type SonoraServiceStatus = 'operational' | 'hybrid_local_cloud' | 'requires_external_infra';

export interface SonoraServiceDescriptor {
  name: string;
  domain: 'media' | 'live' | 'social' | 'security' | 'platform';
  status: SonoraServiceStatus;
  summary: string;
  backendBacking: string;
  costNote: string;
}

/**
 * PARTIE 9 (SON-QUALITY-SECURITY-004) :
 * Architecture technique modulaire des 17 services officiels SONORA.
 * Chaque service documente honnêtement ce qui est réellement opérationnel
 * et ce qui nécessite une infrastructure externe avant montée en charge mondiale.
 */
export const SONORA_SERVICE_REGISTRY: SonoraServiceDescriptor[] = [
  {
    name: 'MediaStorageService',
    domain: 'media',
    status: 'hybrid_local_cloud',
    summary: 'Stockage métadonnées & aperçus dans Firestore + fichiers audio/vidéo lourds en IndexedDB.',
    backendBacking: 'Firestore + IndexedDB (utils/mediaStorage.ts)',
    costNote: 'Inclus localement. Stockage objet externe (Cloud Storage/S3) recommandé pour diffusion mondiale.',
  },
  {
    name: 'MediaUploadService',
    domain: 'media',
    status: 'operational',
    summary: 'Import audio, pochettes, vidéos courtes, photos galerie et mode « Fait maison ».',
    backendBacking: 'ArtistPublishView + PublishTrackModal + IndexedDB',
    costNote: 'Aucun coût API payant requis.',
  },
  {
    name: 'MediaProcessingService',
    domain: 'media',
    status: 'hybrid_local_cloud',
    summary: 'Lecture, extraction de durée audio et préparation des métadonnées côté client.',
    backendBacking: 'Web Audio API + HTMLMediaElement (utils/audioEngine.ts)',
    costNote: 'Traitement serveur FFmpeg externe nécessaire pour transcodage multi-bitrate.',
  },
  {
    name: 'ImageOptimizationService',
    domain: 'media',
    status: 'operational',
    summary: 'Compression et redimensionnement Canvas avant persistance pour respecter la limite 1 Mo Firestore.',
    backendBacking: 'HTML5 Canvas API (utils/mediaStorage.ts)',
    costNote: 'Gratuit côté navigateur.',
  },
  {
    name: 'VideoProcessingService',
    domain: 'media',
    status: 'hybrid_local_cloud',
    summary: 'Validation de format, aperçu et lecture des clips promotionnels et pubs vidéo.',
    backendBacking: 'HTML5 Video + IndexedDB',
    costNote: 'Transcodage adaptatif HLS/DASH externe requis pour forte audience.',
  },
  {
    name: 'LiveScenarioService',
    domain: 'live',
    status: 'operational',
    summary: 'Création et gestion des scénarios, invités, horaires et statuts de directs.',
    backendBacking: 'Firestore liveShows + AdminLiveProductionStudio',
    costNote: 'Inclus dans Firestore.',
  },
  {
    name: 'LiveProductionService',
    domain: 'live',
    status: 'operational',
    summary: 'Régie de préparation des émissions, visuels, règles de diffusion et modération.',
    backendBacking: 'AdminLiveProductionStudio + Firestore',
    costNote: 'Inclus.',
  },
  {
    name: 'LiveBroadcastService',
    domain: 'live',
    status: 'requires_external_infra',
    summary: 'Interface de direct active ; la diffusion vidéo simultanée massive requiert un serveur média RTMP/WebRTC.',
    backendBacking: 'PublicLivePlayerView (flux embed/HLS externe)',
    costNote: 'Présentation préalable des coûts LiveKit/Mux/Agora requise avant activation payante.',
  },
  {
    name: 'LiveChatService',
    domain: 'live',
    status: 'operational',
    summary: 'Chat temps réel pendant les directs avec masquage et blocage modérateur.',
    backendBacking: 'Firestore liveChatMessages + liveModerationLogs',
    costNote: 'Inclus dans quota Firestore.',
  },
  {
    name: 'LiveMusicRightsService',
    domain: 'live',
    status: 'operational',
    summary: 'Déclaration des droits musicaux, crédits compositeurs et suivi des validations.',
    backendBacking: 'TrackCredits + droits déclarés sur tracks & liveShows',
    costNote: 'Inclus.',
  },
  {
    name: 'MessagingService',
    domain: 'social',
    status: 'operational',
    summary: 'Messagerie privée SON-MESSAGING-004, signalements, blocages et notifications.',
    backendBacking: 'Firestore conversations + chatMessages + messageReports',
    costNote: 'Inclus.',
  },
  {
    name: 'ProfileManagementService',
    domain: 'social',
    status: 'operational',
    summary: 'Profils, limite 7 jours sur photo utilisateur (illimitée fondateur), certification & Salle des Trophées.',
    backendBacking: 'Firestore users (règles durée 7j côté serveur) + SettingsView',
    costNote: 'Inclus.',
  },
  {
    name: 'RegistrationService',
    domain: 'security',
    status: 'operational',
    summary: 'Inscription et connexion Firebase Auth (Google / e-mail) avec vérification d’e-mail.',
    backendBacking: 'Firebase Auth + AuthModal',
    costNote: 'Inclus.',
  },
  {
    name: 'PermissionService',
    domain: 'security',
    status: 'operational',
    summary: 'Contrôle centralisé des 9 rôles officiels et blocage côté serveur via firestore.rules.',
    backendBacking: 'SONORA_PERMISSION_ENGINE + permissionAssignments + firestore.rules',
    costNote: 'Inclus.',
  },
  {
    name: 'DesignConfigurationService',
    domain: 'platform',
    status: 'operational',
    summary: 'Tokens CSS dynamiques, fonds d’écran live, catalogues colorés et composants documentés.',
    backendBacking: 'appConfig/designSystem + appConfig/wallpapers + designSystemComponents',
    costNote: 'Inclus.',
  },
  {
    name: 'ReleaseManagementService',
    domain: 'platform',
    status: 'operational',
    summary: 'Suivi des 3 catégories de releases, 9 statuts, tests serveur, diff et rollback.',
    backendBacking: 'sonoraReleases + AdminReleaseManagerPanel',
    costNote: 'Inclus.',
  },
  {
    name: 'AuditLogService',
    domain: 'security',
    status: 'operational',
    summary: 'Journalisation immuable de chaque action administrative sensible (acteur, cible, date, résultat).',
    backendBacking: 'Firestore financialAuditLogs (append-only)',
    costNote: 'Inclus.',
  },
];

export const SONORA_ROLE_LABELS: Record<SonoraPlatformRole, string> = {
  FOUNDER: 'Fondateur (Contrôle Total)',
  ADMIN: 'Administrateur',
  LIVE_MANAGER: 'Responsable LIVE',
  MEDIA_MANAGER: 'Responsable Médias & Catalogues',
  COMMUNICATION_MANAGER: 'Responsable Communication',
  DESIGNER: 'Designer / Atelier Graphique',
  AI_AGENT: 'Agent Intelligent (borné)',
  ARTIST: 'Artiste / Créateur',
  LISTENER: 'Auditeur',
};

export const SONORA_ROLE_PERMISSIONS: Record<SonoraPlatformRole, SonoraPermissionKey[]> = {
  FOUNDER: [
    'access_admin_console',
    'manage_permissions',
    'manage_finances',
    'manage_payments',
    'manage_releases',
    'manage_source_code',
    'manage_design_system',
    'manage_media',
    'manage_live',
    'manage_communications',
    'view_private_conversations',
    'manage_ai_agents',
    'publish_official',
    'manage_trophies',
    'publish_tracks',
  ],
  ADMIN: [
    'access_admin_console',
    'manage_payments',
    'manage_releases',
    'manage_media',
    'manage_live',
    'manage_communications',
    'manage_ai_agents',
    'publish_official',
    'manage_trophies',
    'publish_tracks',
  ],
  LIVE_MANAGER: ['access_admin_console', 'manage_live', 'publish_tracks'],
  MEDIA_MANAGER: ['access_admin_console', 'manage_media', 'publish_official', 'publish_tracks'],
  COMMUNICATION_MANAGER: ['access_admin_console', 'manage_communications', 'publish_official'],
  DESIGNER: ['access_admin_console', 'manage_design_system', 'manage_media', 'manage_trophies'],
  AI_AGENT: ['manage_media', 'publish_official'],
  ARTIST: ['publish_tracks'],
  LISTENER: [],
};

export const SONORA_PERMISSION_LABELS: Record<SonoraPermissionKey, string> = {
  access_admin_console: 'Accéder à la console privée',
  manage_permissions: 'Gérer les rôles et permissions',
  manage_finances: 'Accéder aux finances & rapports',
  manage_payments: 'Valider / configurer les paiements',
  manage_releases: 'Gérer & publier les releases',
  manage_source_code: 'Modifier le code & moteur dev',
  manage_design_system: 'Modifier le Design System & thèmes',
  manage_media: 'Gérer médias, catalogues & IA',
  manage_live: 'Produire & modérer les LIVES',
  manage_communications: 'Gérer annonces & messagerie support',
  view_private_conversations: 'Auditer conversations signalées',
  manage_ai_agents: 'Configurer les agents IA',
  publish_official: 'Publier des contenus officiels',
  manage_trophies: 'Créer & attribuer des trophées',
  publish_tracks: 'Publier des chansons',
};

export const TROPHY_HALL_THEMES: Record<
  string,
  { label: string; gradient: string; border: string; accent: string; badge: string }
> = {
  royal_gold: {
    label: 'Or Royal',
    gradient: 'from-[#2A1D06] via-[#171108] to-[#0D081C]',
    border: 'border-[#FFB800]/60',
    accent: 'text-[#FFD166]',
    badge: 'bg-[#FFB800]/20 text-[#FFD166] border-[#FFB800]/40',
  },
  galactic_platinum: {
    label: 'Platine Galactique',
    gradient: 'from-[#182236] via-[#101424] to-[#090612]',
    border: 'border-sky-300/50',
    accent: 'text-sky-200',
    badge: 'bg-sky-400/20 text-sky-200 border-sky-300/40',
  },
  imperial_emerald: {
    label: 'Émeraude Impérial',
    gradient: 'from-[#07261A] via-[#0B1916] to-[#090612]',
    border: 'border-[#1DB954]/60',
    accent: 'text-[#4ade80]',
    badge: 'bg-[#1DB954]/20 text-[#4ade80] border-[#1DB954]/40',
  },
  neon_stage: {
    label: 'Néon Scène',
    gradient: 'from-[#2D0E3A] via-[#190B2E] to-[#090612]',
    border: 'border-[#FF2D85]/60',
    accent: 'text-[#FF85B3]',
    badge: 'bg-[#FF2D85]/20 text-[#FF85B3] border-[#FF2D85]/40',
  },
  cosmic_obsidian: {
    label: 'Obsidienne Cosmique',
    gradient: 'from-[#1F173A] via-[#110C22] to-[#06040D]',
    border: 'border-[#8B2DF5]/60',
    accent: 'text-[#C49BFF]',
    badge: 'bg-[#8B2DF5]/20 text-[#C49BFF] border-[#8B2DF5]/40',
  },
};

export function hasSonoraPermission(
  role: SonoraPlatformRole,
  key: SonoraPermissionKey,
  customPermissions?: SonoraPermissionKey[],
  suspended?: boolean
): boolean {
  if (suspended) return false;
  if (role === 'FOUNDER') return true;
  if (SONORA_ROLE_PERMISSIONS[role]?.includes(key)) return true;
  return Boolean(customPermissions?.includes(key));
}
