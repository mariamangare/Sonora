import { AiCatalogAgent, AiCatalogDomain } from '../types';

export const AI_DOMAIN_META: Record<
  AiCatalogDomain,
  { label: string; colorClass: string; badgeClass: string; description: string }
> = {
  economy: {
    label: 'Économie & Devises',
    colorClass: 'text-amber-300',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    description: 'Devise active (FCFA/ECO), frais, reversements et règles commerciales.',
  },
  plans: {
    label: 'Offres & Abonnements',
    colorClass: 'text-emerald-300',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
    description: 'Formules Gratuit/Starter/Pro/Premium, quotas et avantages actifs.',
  },
  ads: {
    label: 'Publicités & Planning',
    colorClass: 'text-pink-300',
    badgeClass: 'bg-pink-500/20 text-pink-200 border-pink-400/50',
    description: 'Campagnes sponsorisées, ordres de passage, créneaux et formats.',
  },
  ui_brand: {
    label: 'UI & Identité Sonora',
    colorClass: 'text-purple-300',
    badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-400/50',
    description: 'Moteur UI Spec, références validées, logos officiels et thèmes.',
  },
  media: {
    label: 'Studio & Médias',
    colorClass: 'text-sky-300',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
    description: 'SONORA_DESIGN_STUDIO, bibliothèque centrale et visuels validés.',
  },
  moderation: {
    label: 'Modération & Sécurité',
    colorClass: 'text-rose-300',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
    description: 'Signalements, vérifications artiste, suspensions et contrôle d’accès.',
  },
  awards: {
    label: 'Classements & Awards',
    colorClass: 'text-yellow-300',
    badgeClass: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/50',
    description: 'Cérémonies Grammy Awards, jurys, votes et renouvellement des candidats.',
  },
  support: {
    label: 'Annonces & Support',
    colorClass: 'text-teal-300',
    badgeClass: 'bg-teal-500/20 text-teal-200 border-teal-400/50',
    description: 'Notifications officielles, SLA des 12 organisations et messagerie.',
  },
};

export const AI_DOMAIN_LIST = Object.keys(AI_DOMAIN_META) as AiCatalogDomain[];

export function buildDefaultAiCatalogAgents(
  actorEmail: string
): Omit<AiCatalogAgent, 'updatedAt'>[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'ai_cat_economy',
      name: 'Agent Économie & Devise ECO',
      roleTitle: 'Synchronisation monétaire & commerciale',
      description:
        'Applique immédiatement chaque changement de devise (ex. FCFA → ECO), de taux de commission ou de seuil de reversement sur les calculs et vérifications.',
      domain: 'economy',
      watchedDomains: ['economy', 'plans'],
      directive:
        'Recalculer les libellés tarifaires, commissions Sonora/Artiste/Ayants droit et seuils de paiement dès toute modification économique.',
      mode: 'realtime',
      priority: 'critical',
      enabled: true,
      autoApply: true,
      version: 1,
      appliedCount: 0,
      lastSyncAt: now,
      lastChangeSummary: 'Initialisé et connecté aux règles commerciales et à la devise active.',
      lastAppliedByEmail: actorEmail,
      createdByEmail: actorEmail,
    },
    {
      id: 'ai_cat_plans',
      name: 'Agent Offres & Quotas',
      roleTitle: 'Application des abonnements créateurs',
      description:
        'Met à jour instantanément les quotas de publication, durées, avantages et périodes d’essai lorsque l’administrateur modifie une formule.',
      domain: 'plans',
      watchedDomains: ['plans', 'economy'],
      directive:
        'Vérifier la cohérence des prix, quotas et droits d’accès entre les formules Gratuit, Starter, Pro et Premium à chaque sauvegarde.',
      mode: 'realtime',
      priority: 'high',
      enabled: true,
      autoApply: true,
      version: 1,
      appliedCount: 0,
      lastSyncAt: now,
      lastChangeSummary: 'Initialisé et connecté au catalogue des abonnements.',
      lastAppliedByEmail: actorEmail,
      createdByEmail: actorEmail,
    },
    {
      id: 'ai_cat_ads',
      name: 'Agent Publicités & Planning',
      roleTitle: 'Orchestration des campagnes sponsorisées',
      description:
        'Prend en compte en temps réel chaque validation, pause, ordre de passage ou changement d’horaire publicitaire.',
      domain: 'ads',
      watchedDomains: ['ads', 'media'],
      directive:
        'Actualiser la file de diffusion, contrôler les plafonds de budget et signaler toute campagne expirée ou en attente de preuve.',
      mode: 'realtime',
      priority: 'high',
      enabled: true,
      autoApply: true,
      version: 1,
      appliedCount: 0,
      lastSyncAt: now,
      lastChangeSummary: 'Initialisé et connecté au gestionnaire de campagnes.',
      lastAppliedByEmail: actorEmail,
      createdByEmail: actorEmail,
    },
    {
      id: 'ai_cat_ui_brand',
      name: 'Agent Conformité UI & Identité',
      roleTitle: 'Gardien SONORA_UI_SPECIFICATION_ENGINE',
      description:
        'Applique en direct les verrous du fondateur, le contrôle des références approuvées et la publication autorisée du logo officiel.',
      domain: 'ui_brand',
      watchedDomains: ['ui_brand', 'media'],
      directive:
        'Respecter strictement FIXED_LAYOUT, NO_AUTONOMOUS_REDESIGN et DESIGN_APPROVAL_REQUIRED ; ne jamais remplacer un logo publié sans ordre explicite.',
      mode: 'realtime',
      priority: 'critical',
      enabled: true,
      autoApply: true,
      version: 1,
      appliedCount: 0,
      lastSyncAt: now,
      lastChangeSummary: 'Initialisé et verrouillé sur les 7 règles du moteur UI Spec.',
      lastAppliedByEmail: actorEmail,
      createdByEmail: actorEmail,
    },
    {
      id: 'ai_cat_media',
      name: 'Agent Médias & Studio Graphique',
      roleTitle: 'Indexation SONORA_ASSET_LIBRARY',
      description:
        'Suit chaque import galerie, montage Canva/Figma, remplacement versionné ou publication de ressource dans la bibliothèque centrale.',
      domain: 'media',
      watchedDomains: ['media', 'ui_brand', 'ads'],
      directive:
        'Contrôler le format, la taille, les droits d’utilisation et le numéro de version de chaque visuel ou vidéo avant mise en ligne.',
      mode: 'realtime',
      priority: 'medium',
      enabled: true,
      autoApply: true,
      version: 1,
      appliedCount: 0,
      lastSyncAt: now,
      lastChangeSummary: 'Initialisé et relié au studio graphique et à la médiathèque.',
      lastAppliedByEmail: actorEmail,
      createdByEmail: actorEmail,
    },
    {
      id: 'ai_cat_moderation',
      name: 'Agent Modération & Sécurité',
      roleTitle: 'Surveillance comptes, droits & signalements',
      description:
        'Réagit en direct aux nouvelles décisions de modération, vérifications artiste et alertes pour maintenir une plateforme sûre.',
      domain: 'moderation',
      watchedDomains: ['moderation', 'support'],
      directive:
        'Prioriser les signalements non traités, vérifier la cohérence des comptes restreints et tracer chaque décision dans le journal d’audit.',
      mode: 'realtime',
      priority: 'critical',
      enabled: true,
      autoApply: true,
      version: 1,
      appliedCount: 0,
      lastSyncAt: now,
      lastChangeSummary: 'Initialisé et actif sur les signalements et vérifications.',
      lastAppliedByEmail: actorEmail,
      createdByEmail: actorEmail,
    },
    {
      id: 'ai_cat_awards',
      name: 'Agent Classements & Awards',
      roleTitle: 'Jury professionnel & renouvellement des éditions',
      description:
        'Prend en compte immédiatement chaque changement de cérémonie, mode de vote payant/gratuit, catégorie ou attribution de trophée.',
      domain: 'awards',
      watchedDomains: ['awards', 'economy'],
      directive:
        'Actualiser les classements vérifiés, surveiller l’intégrité des votes payants et préparer l’affichage des trophées sur les profils gagnants.',
      mode: 'realtime',
      priority: 'high',
      enabled: true,
      autoApply: true,
      version: 1,
      appliedCount: 0,
      lastSyncAt: now,
      lastChangeSummary: 'Initialisé et connecté aux cérémonies et trophées.',
      lastAppliedByEmail: actorEmail,
      createdByEmail: actorEmail,
    },
    {
      id: 'ai_cat_support',
      name: 'Agent Annonces & 12 Organisations',
      roleTitle: 'Coordination communautaire & SLA',
      description:
        'Synchronise les paramètres des 12 organisations (communautés, festivals, défis, académie, support) et les annonces globales.',
      domain: 'support',
      watchedDomains: ['support', 'moderation', 'awards'],
      directive:
        'Relayer instantanément les réglages SLA, règles de modération communautaire et notifications destinées aux créateurs et fans.',
      mode: 'realtime',
      priority: 'medium',
      enabled: true,
      autoApply: true,
      version: 1,
      appliedCount: 0,
      lastSyncAt: now,
      lastChangeSummary: 'Initialisé et relié aux paramètres des 12 organisations.',
      lastAppliedByEmail: actorEmail,
      createdByEmail: actorEmail,
    },
  ];
}
