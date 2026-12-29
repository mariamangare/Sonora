import {
  AcademyCategory,
  FestivalScope,
  OrgSettings,
  RecordType,
  SupportTicketCategory,
} from '../types';

export const FESTIVAL_SCOPE_LABELS: Record<FestivalScope, string> = {
  regional: 'Festival régional',
  national: 'Festival national',
  african: 'Festival africain',
  international: 'Festival international',
};

export const ACADEMY_CATEGORY_LABELS: Record<AcademyCategory, string> = {
  publication: 'Conseils de publication',
  editing: 'Formation au montage',
  communication: 'Communication & image',
  community: 'Gestion de communauté',
  monetization: 'Monétisation responsable',
  rights: 'Droits & protection',
};

export const RECORD_TYPE_LABELS: Record<RecordType, string> = {
  most_watched_month: 'Vidéo la plus regardée du mois',
  growth_record: 'Record de progression créateur',
  follower_surge: 'Plus grande progression d’abonnés',
  best_collaboration: 'Meilleure collaboration',
  regional_performance: 'Performance régionale remarquable',
  popular_streak: 'Série de publications populaires',
};

export const SUPPORT_CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  general: 'Questions générales',
  technical: 'Assistance technique',
  claim: 'Réclamation',
  content_report: 'Signalement de contenu',
  account: 'Problème lié au compte',
  assistance: 'Demande d’assistance',
  moderation_appeal: 'Contestation de modération',
  subscription: 'Problème d’abonnement',
  payment: 'Problème de paiement',
  impersonation: 'Usurpation d’identité',
  abuse: 'Signalement d’abus',
};

export const DEFAULT_ORG_SETTINGS: OrgSettings = {
  communitiesAllowMemberCreation: true,
  communityPostsRequireApproval: false,
  challengesRequireModeration: true,
  challengePublicVoteDefault: true,
  ambassadorAutoInviteThreshold: 1000,
  brandMinPartnershipBudget: 25000,
  academyCertMinMinutes: 15,
  supportSlaHours: 24,
  regionalProgressionLevels: [
    'Ville / Commune',
    'Département',
    'Région',
    'National',
    'Afrique',
    'International',
  ],
  observatoryPublicEnabled: true,
};

export const DEFAULT_ACADEMY_STARTER_COURSES = [
  {
    id: 'course_pub_base',
    title: 'Publier efficacement sur Sonora',
    description: 'Structurer un titre, des crédits, des visuels nets et un calendrier régulier.',
    category: 'publication' as AcademyCategory,
    level: 'debutant' as const,
    durationMinutes: 25,
    keyLessons: [
      'Optimiser titre, catégorie et description',
      'Renseigner tous les crédits ayants droit',
      'Planifier une série de publications cohérente',
    ],
    certificateTitle: 'Certificat Publication Sonora',
    isPublished: true,
    sortOrder: 1,
  },
  {
    id: 'course_edit_pro',
    title: 'Montage vidéo & rythme narratif',
    description: 'Capter l’attention dès les 3 premières secondes et soigner le son.',
    category: 'editing' as AcademyCategory,
    level: 'intermediaire' as const,
    durationMinutes: 35,
    keyLessons: [
      'Structurer accroche, corps et chute',
      'Équilibrer voix et musique de fond',
      'Exporter en haute qualité légère pour mobile',
    ],
    certificateTitle: 'Certificat Montage Créatif',
    isPublished: true,
    sortOrder: 2,
  },
  {
    id: 'course_community',
    title: 'Animer et fidéliser sa communauté',
    description: 'Gérer un groupe de fans sain, modérer avec justesse et créer des rendez-vous.',
    category: 'community' as AcademyCategory,
    level: 'debutant' as const,
    durationMinutes: 20,
    keyLessons: [
      'Définir la charte de respect de sa communauté',
      'Organiser des événements et badges fidèles',
      'Répondre aux retours constructifs',
    ],
    certificateTitle: 'Certificat Community Management',
    isPublished: true,
    sortOrder: 3,
  },
];
