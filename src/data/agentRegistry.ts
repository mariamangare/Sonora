import {
  AdCampaign,
  ArtistPayout,
  ArtistVerification,
  ContentReport,
  OperationalIncident,
  PaymentRequest,
  Track,
  UserProfile,
} from '../types';
import { evaluateCampaignSchedule } from '../utils/adScheduler';
import { normalizePaymentRef, timestampToMs } from '../utils/financeEngine';

export type AgentDomain =
  | 'assistance'
  | 'onboarding'
  | 'controls'
  | 'support'
  | 'moderation'
  | 'verifications'
  | 'reports'
  | 'monitoring'
  | 'notifications_tasks';

export const AGENT_DOMAIN_LABELS: Record<AgentDomain, string> = {
  assistance: 'Assistance utilisateurs',
  onboarding: 'Orientation inscriptions',
  controls: 'Contrôles autorisés',
  support: 'Support & Réponses',
  moderation: 'Modération catalogue',
  verifications: 'Vérifications admin.',
  reports: 'Rapports & Synthèses',
  monitoring: 'Surveillance & Anomalies',
  notifications_tasks: 'Notifications & Tâches',
};

export interface AutomatedAgentDef {
  id: string;
  code: string;
  name: string;
  domain: AgentDomain;
  mission: string;
  permissions: string[];
  canTouchMoney: false;
  escalatesToHuman: true;
  checkKey:
    | 'pending_payments'
    | 'duplicate_refs'
    | 'expiring_subs'
    | 'expired_subs'
    | 'pending_verifs'
    | 'pending_reports'
    | 'open_incidents'
    | 'payout_backlog'
    | 'campaign_health'
    | 'catalog_quality'
    | 'user_health'
    | 'general_audit';
}

const DOMAIN_SPECS: Array<{
  domain: AgentDomain;
  prefix: string;
  permissions: string[];
  tasks: Array<{ name: string; mission: string; checkKey: AutomatedAgentDef['checkKey'] }>;
}> = [
  {
    domain: 'assistance',
    prefix: 'AST',
    permissions: ['read_help_state', 'draft_user_reply'],
    tasks: [
      { name: 'Assistant Écoute Gratuite', mission: 'Guide les auditeurs sur la lecture libre et les files d’attente.', checkKey: 'user_health' },
      { name: 'Assistant Bibliothèque', mission: 'Aide à organiser favoris, playlists et albums.', checkKey: 'user_health' },
      { name: 'Assistant Hors Connexion', mission: 'Diagnostique les téléchargements autorisés et le quota PWA.', checkKey: 'user_health' },
      { name: 'Assistant Mobile Money', mission: 'Explique les étapes de dépôt et la saisie de référence.', checkKey: 'pending_payments' },
      { name: 'Assistant Achats Unitaires', mission: 'Vérifie l’état des droits après achat d’une chanson.', checkKey: 'pending_payments' },
      { name: 'Assistant Abonnements', mission: 'Informe sur la durée, les quotas et le renouvellement.', checkKey: 'expiring_subs' },
      { name: 'Assistant Profil Artiste', mission: 'Aide les artistes à compléter leur bio et bannière.', checkKey: 'catalog_quality' },
      { name: 'Assistant Publication Audio', mission: 'Contrôle la complétude des crédits et pochettes.', checkKey: 'catalog_quality' },
      { name: 'Assistant Revenus Artiste', mission: 'Explique le calcul des parts et le seuil de reversement.', checkKey: 'payout_backlog' },
      { name: 'Assistant Annonceurs', mission: 'Accompagne les marques sur les formats publicitaires.', checkKey: 'campaign_health' },
      { name: 'Assistant Accessibilité Mobile', mission: 'Suit l’expérience sur Android, iPhone et tablette.', checkKey: 'general_audit' },
      { name: 'Assistant Langues & Devises', mission: 'Vérifie la cohérence des libellés et devises affichées.', checkKey: 'general_audit' },
    ],
  },
  {
    domain: 'onboarding',
    prefix: 'ONB',
    permissions: ['read_new_profiles', 'suggest_next_step'],
    tasks: [
      { name: 'Orientation Auditeur', mission: 'Accueille les nouveaux auditeurs vers leurs genres préférés.', checkKey: 'user_health' },
      { name: 'Orientation Artiste', mission: 'Guide les nouveaux artistes vers la publication du 1er titre.', checkKey: 'catalog_quality' },
      { name: 'Orientation Producteur', mission: 'Oriente les producteurs vers la gestion des crédits.', checkKey: 'catalog_quality' },
      { name: 'Orientation Ayants Droit', mission: 'Informe sur la répartition contractuelle des droits.', checkKey: 'general_audit' },
      { name: 'Orientation Certification', mission: 'Prépare le dossier d’identité avant envoi à l’admin.', checkKey: 'pending_verifs' },
      { name: 'Orientation Annonceur', mission: 'Aide à créer la fiche entreprise et la 1re campagne.', checkKey: 'campaign_health' },
      { name: 'Orientation Partenaire Sponsor', mission: 'Explique les placements plein écran et vidéos promo.', checkKey: 'campaign_health' },
      { name: 'Vérificateur Profil Incomplet', mission: 'Repère les comptes sans nom affiché ou pays renseigné.', checkKey: 'user_health' },
      { name: 'Accueil Nouveaux Talents', mission: 'Identifie les nouveaux créateurs actifs à encourager.', checkKey: 'catalog_quality' },
      { name: 'Checklist Droits d’Auteur', mission: 'Vérifie la déclaration des droits lors de l’inscription créateur.', checkKey: 'catalog_quality' },
      { name: 'Guide Installation PWA', mission: 'Oriente les utilisateurs mobiles vers l’ajout à l’écran d’accueil.', checkKey: 'general_audit' },
      { name: 'Guide Sécurité Compte', mission: 'Rappelle la vérification e-mail et les bonnes pratiques.', checkKey: 'user_health' },
    ],
  },
  {
    domain: 'controls',
    prefix: 'CTL',
    permissions: ['read_metadata', 'flag_anomaly'],
    tasks: [
      { name: 'Contrôle Doublons Référence', mission: 'Détecte toute référence Mobile Money soumise plus d’une fois.', checkKey: 'duplicate_refs' },
      { name: 'Contrôle Écart Montant', mission: 'Signale les dépôts dont le montant déclaré diffère du prix.', checkKey: 'pending_payments' },
      { name: 'Contrôle Capture Seule', mission: 'Marque les demandes sans référence texte pour revue renforcée.', checkKey: 'pending_payments' },
      { name: 'Contrôle Abonnements Expirés', mission: 'Liste les abonnements actifs dont la date de fin est dépassée.', checkKey: 'expired_subs' },
      { name: 'Contrôle Pré-Expiration J-7', mission: 'Identifie les abonnés expirant dans les 7 prochains jours.', checkKey: 'expiring_subs' },
      { name: 'Contrôle Reversements Complets', mission: 'Vérifie que chaque reversement a un bénéficiaire et numéro valides.', checkKey: 'payout_backlog' },
      { name: 'Contrôle Campagnes Non Payées', mission: 'S’assure qu’aucune campagne non payée ne passe en diffusion.', checkKey: 'campaign_health' },
      { name: 'Contrôle Plafonds Pub', mission: 'Repère les campagnes proches de leur budget ou limite d’impressions.', checkKey: 'campaign_health' },
      { name: 'Contrôle Titres Sans Pochette', mission: 'Liste les morceaux publiés manquant de visuel.', checkKey: 'catalog_quality' },
      { name: 'Contrôle Crédits Musicaux', mission: 'Détecte les titres à vendre sans compositeur ou producteur.', checkKey: 'catalog_quality' },
      { name: 'Contrôle Comptes Suspendus', mission: 'Vérifie que les motifs de suspension sont renseignés.', checkKey: 'user_health' },
      { name: 'Contrôle Cohérence Liens Pub', mission: 'Vérifie la validité des liens externes HTTPS des annonces.', checkKey: 'campaign_health' },
    ],
  },
  {
    domain: 'support',
    prefix: 'SUP',
    permissions: ['read_tickets', 'prepare_response'],
    tasks: [
      { name: 'Tri Tickets Paiement', mission: 'Classe les demandes de paiement bloquées par ancienneté.', checkKey: 'pending_payments' },
      { name: 'Tri Tickets Téléchargement', mission: 'Regroupe les incidents de téléchargement échoué.', checkKey: 'open_incidents' },
      { name: 'Tri Tickets Abonnement', mission: 'Repère les abonnements validés mais signalés non actifs.', checkKey: 'open_incidents' },
      { name: 'Tri Tickets Reversement', mission: 'Priorise les demandes de retrait en retard.', checkKey: 'payout_backlog' },
      { name: 'Tri Tickets Publicité', mission: 'Suivi des campagnes non diffusées ou refusées.', checkKey: 'campaign_health' },
      { name: 'Tri Réclamations', mission: 'Centralise les réclamations clients pour escalade humaine.', checkKey: 'open_incidents' },
      { name: 'Suivi Remboursements', mission: 'Identifie les dossiers de remboursement ouverts.', checkKey: 'open_incidents' },
      { name: 'Détection Attente Longue (>48h)', mission: 'Alerte sur les dossiers restés sans réponse depuis 48h.', checkKey: 'pending_payments' },
      { name: 'Assistant Réponse Standard', mission: 'Prépare des réponses claires pour l’équipe support.', checkKey: 'open_incidents' },
      { name: 'Vérification Suivi Résolution', mission: 'Vérifie les incidents marqués résolus sans note finale.', checkKey: 'open_incidents' },
      { name: 'Escalade Urgences Critiques', mission: 'Fait remonter immédiatement les incidents de gravité critique.', checkKey: 'open_incidents' },
      { name: 'Suivi Satisfaction Post-Ticket', mission: 'Mesure la clôture des dossiers support traités.', checkKey: 'open_incidents' },
    ],
  },
  {
    domain: 'moderation',
    prefix: 'MOD',
    permissions: ['read_reports', 'recommend_action'],
    tasks: [
      { name: 'Modération Signalements Titres', mission: 'Priorise les titres signalés par les auditeurs.', checkKey: 'pending_reports' },
      { name: 'Modération Signalements Comptes', mission: 'Surveille les comptes faisant l’objet de plaintes répétées.', checkKey: 'pending_reports' },
      { name: 'Détection Multi-Signalements', mission: 'Alerte lorsqu’un titre cumule plusieurs signalements.', checkKey: 'pending_reports' },
      { name: 'Modération Titres Brouillons', mission: 'Liste les brouillons anciens en attente de nettoyage.', checkKey: 'catalog_quality' },
      { name: 'Contrôle Métadonnées Abusives', mission: 'Repère les titres ou descriptions vides ou tronquées.', checkKey: 'catalog_quality' },
      { name: 'Revue Créations Pub', mission: 'Liste les publicités soumises à validation éditoriale.', checkKey: 'campaign_health' },
      { name: 'Veille Fraude Références', mission: 'Signale les schémas de références suspectes ou répétitives.', checkKey: 'duplicate_refs' },
      { name: 'Veille Usurpation Artiste', mission: 'Signale les homonymes à vérifier lors des certifications.', checkKey: 'pending_verifs' },
      { name: 'Contrôle Droits de Vente', mission: 'Vérifie les titres payants déclarant leurs droits.', checkKey: 'catalog_quality' },
      { name: 'Suivi Décisions Proportionnées', mission: 'Contrôle que chaque blocage possède un motif traçable.', checkKey: 'user_health' },
      { name: 'Revue Réexaminations', mission: 'Liste les dossiers suspendus à réexaminer périodiquement.', checkKey: 'user_health' },
      { name: 'Nettoyage Dossiers Rejetés', mission: 'Synthétise les signalements classés sans suite.', checkKey: 'pending_reports' },
    ],
  },
  {
    domain: 'verifications',
    prefix: 'VER',
    permissions: ['read_verifications', 'flag_missing_doc'],
    tasks: [
      { name: 'Vérif. Identité Artiste', mission: 'Contrôle la présence du nom légal et du nom de scène.', checkKey: 'pending_verifs' },
      { name: 'Vérif. Contact Téléphone', mission: 'Signale les dossiers de certification sans numéro joignable.', checkKey: 'pending_verifs' },
      { name: 'Vérif. Liens Officiels', mission: 'Contrôle les réseaux et liens de distributeur renseignés.', checkKey: 'pending_verifs' },
      { name: 'Vérif. Preuve Visuelle KYC', mission: 'Vérifie la pièce justificative jointe au dossier.', checkKey: 'pending_verifs' },
      { name: 'Vérif. Déclaration Droits', mission: 'Confirme l’acceptation des conditions de droits d’auteur.', checkKey: 'pending_verifs' },
      { name: 'Vérif. Annonceurs Entreprises', mission: 'Identifie les profils annonceurs en attente de badge.', checkKey: 'campaign_health' },
      { name: 'Vérif. Dossiers Demandes Infos', mission: 'Suit les paiements en attente de complément d’information.', checkKey: 'pending_payments' },
      { name: 'Vérif. Dossiers Escaladés', mission: 'Liste les vérifications de paiement transférées au responsable.', checkKey: 'pending_payments' },
      { name: 'Vérif. Validation Indépendante', mission: 'Vérifie la coche de contrôle indépendant avant paiement.', checkKey: 'pending_payments' },
      { name: 'Vérif. Reversements Payés', mission: 'Contrôle la présence des 6 preuves obligatoires sur les retraits.', checkKey: 'payout_backlog' },
      { name: 'Vérif. Sécurité E-mails Co-Admin', mission: 'Contrôle la liste des comptes délégués actifs.', checkKey: 'general_audit' },
      { name: 'Vérif. Historique Modifications', mission: 'S’assure de la journalisation continue des revues.', checkKey: 'general_audit' },
    ],
  },
  {
    domain: 'reports',
    prefix: 'RPT',
    permissions: ['read_aggregates', 'generate_summary'],
    tasks: [
      { name: 'Synthèse Quotidienne Membres', mission: 'Compte les membres actifs, artistes et certifiés.', checkKey: 'user_health' },
      { name: 'Synthèse Catalogue Audio', mission: 'Agrège titres publiés, brouillons et titres en vente.', checkKey: 'catalog_quality' },
      { name: 'Synthèse Validations Paiement', mission: 'Résume les demandes soumises, en cours et bloquées.', checkKey: 'pending_payments' },
      { name: 'Synthèse Reversements Artistes', mission: 'Mesure la file d’attente des demandes de retrait.', checkKey: 'payout_backlog' },
      { name: 'Synthèse Publicitaire', mission: 'Agrège campagnes actives, vues et taux de clics réels.', checkKey: 'campaign_health' },
      { name: 'Synthèse Incidents Ouverts', mission: 'Classe les incidents par gravité et statut.', checkKey: 'open_incidents' },
      { name: 'Synthèse Modération', mission: 'Compte les signalements en attente et résolus.', checkKey: 'pending_reports' },
      { name: 'Synthèse Certifications', mission: 'Suivi du ratio d’artistes certifiés sur la plateforme.', checkKey: 'pending_verifs' },
      { name: 'Synthèse Abonnements Actifs', mission: 'État des renouvellements et expirations imminentes.', checkKey: 'expiring_subs' },
      { name: 'Synthèse Échecs Récurrents', mission: 'Détecte les catégories d’incidents les plus fréquentes.', checkKey: 'open_incidents' },
      { name: 'Synthèse Nouveaux Talents', mission: 'Identifie les titres à fort ratio likes/écoutes.', checkKey: 'catalog_quality' },
      { name: 'Synthèse Globale Direction', mission: 'Produit un bilan exécutif instantané de Sonora.', checkKey: 'general_audit' },
    ],
  },
  {
    domain: 'monitoring',
    prefix: 'MON',
    permissions: ['read_metrics', 'emit_alert'],
    tasks: [
      { name: 'Sonde File Paiements', mission: 'Alerte si plus de 5 dépôts attendent validation.', checkKey: 'pending_payments' },
      { name: 'Sonde Doublons Fraude', mission: 'Alerte immédiate en cas de référence dupliquée.', checkKey: 'duplicate_refs' },
      { name: 'Sonde Incidents Critiques', mission: 'Surveille tout incident de niveau critique ou élevé.', checkKey: 'open_incidents' },
      { name: 'Sonde Campagnes Expirées', mission: 'Repère toute campagne dont l’échéance est dépassée.', checkKey: 'campaign_health' },
      { name: 'Sonde Budget Pub Épuisé', mission: 'Signale les campagnes ayant atteint leur budget.', checkKey: 'campaign_health' },
      { name: 'Sonde Reversements En Retard', mission: 'Repère les demandes de retrait ouvertes depuis >72h.', checkKey: 'payout_backlog' },
      { name: 'Sonde Vérifications KYC', mission: 'Alerte sur les dossiers de certification en attente.', checkKey: 'pending_verifs' },
      { name: 'Sonde Signalements Abus', mission: 'Alerte dès qu’un signalement reste non traité.', checkKey: 'pending_reports' },
      { name: 'Sonde Expirations Proches', mission: 'Surveille les abonnements expirant prochainement.', checkKey: 'expiring_subs' },
      { name: 'Sonde Abonnements Dépassés', mission: 'Détecte les droits expirés encore actifs.', checkKey: 'expired_subs' },
      { name: 'Sonde Qualité Catalogue', mission: 'Détecte les anomalies de métadonnées sur les morceaux.', checkKey: 'catalog_quality' },
      { name: 'Sonde Santé Générale', mission: 'Indicateur synthétique de charge opérationnelle.', checkKey: 'general_audit' },
    ],
  },
  {
    domain: 'notifications_tasks',
    prefix: 'NTF',
    permissions: ['queue_notification', 'organize_task'],
    tasks: [
      { name: 'Rappel Paiements en Attente', mission: 'Prépare la file de relance interne des vérificateurs.', checkKey: 'pending_payments' },
      { name: 'Rappel Pré-Expiration Abonné', mission: 'Identifie les abonnés à notifier avant échéance.', checkKey: 'expiring_subs' },
      { name: 'Rappel Fin d’Abonnement', mission: 'Liste les comptes à basculer vers le statut expiré.', checkKey: 'expired_subs' },
      { name: 'Rappel Certification Artiste', mission: 'Priorise les notifications de validation ou refus.', checkKey: 'pending_verifs' },
      { name: 'Rappel Reversement Traité', mission: 'Prépare les confirmations de virement artiste.', checkKey: 'payout_backlog' },
      { name: 'Rappel Fin de Campagne Pub', mission: 'Identifie les annonceurs à prévenir en fin de cycle.', checkKey: 'campaign_health' },
      { name: 'Rappel Tickets Non Assignés', mission: 'Repère les incidents sans responsable désigné.', checkKey: 'open_incidents' },
      { name: 'Organisation Backlog Support', mission: 'Trie les tâches support par priorité décroissante.', checkKey: 'open_incidents' },
      { name: 'Organisation File Modération', mission: 'Ordonne les signalements du plus ancien au plus récent.', checkKey: 'pending_reports' },
      { name: 'Organisation File Finance', mission: 'Structure les contrôles quotidiens paiements & retraits.', checkKey: 'payout_backlog' },
      { name: 'Organisation Rotation Pub', mission: 'Vérifie l’ordre actif des annonces plein écran.', checkKey: 'campaign_health' },
      { name: 'Journalisation Reprises Tâches', mission: 'Recense les tâches nécessitant une nouvelle exécution.', checkKey: 'general_audit' },
    ],
  },
];

export const AUTOMATED_AGENTS_REGISTRY: AutomatedAgentDef[] = DOMAIN_SPECS.flatMap((spec) =>
  spec.tasks.map((task, idx) => ({
    id: `ag_${spec.prefix.toLowerCase()}_${String(idx + 1).padStart(2, '0')}`,
    code: `${spec.prefix}-${String(idx + 1).padStart(2, '0')}`,
    name: task.name,
    domain: spec.domain,
    mission: task.mission,
    permissions: spec.permissions,
    canTouchMoney: false as const,
    escalatesToHuman: true as const,
    checkKey: task.checkKey,
  }))
);

export interface AgentCheckContext {
  users: UserProfile[];
  tracks: Track[];
  paymentRequests: PaymentRequest[];
  artistVerifications: ArtistVerification[];
  contentReports: ContentReport[];
  artistPayouts: ArtistPayout[];
  adCampaigns: AdCampaign[];
  incidents: OperationalIncident[];
}

export interface AgentCheckResult {
  agentId: string;
  agentName: string;
  status: 'ok' | 'warning' | 'action';
  summary: string;
  count: number;
  escalate: boolean;
  checkedAt: string;
}

export function runDeterministicAgentCheck(
  agent: AutomatedAgentDef,
  ctx: AgentCheckContext
): AgentCheckResult {
  const now = Date.now();
  const checkedAt = new Date(now).toISOString();

  const pendingPayments = ctx.paymentRequests.filter((r) =>
    ['submitted', 'pending', 'verifying', 'needs_info', 'escalated'].includes(r.status)
  );
  const refCounts = new Map<string, number>();
  ctx.paymentRequests.forEach((r) => {
    const key = normalizePaymentRef(r.normalizedRef || r.referenceCode);
    if (key) refCounts.set(key, (refCounts.get(key) || 0) + 1);
  });
  const duplicateRefs = Array.from(refCounts.values()).filter((c) => c > 1).length;

  const expiringSubs = ctx.users.filter((u) => {
    if (u.subscriptionStatus !== 'active' || !u.subscriptionExpiresAt) return false;
    const ms = Date.parse(u.subscriptionExpiresAt);
    return Number.isFinite(ms) && ms > now && ms - now <= 7 * 86400000;
  });
  const expiredSubs = ctx.users.filter((u) => {
    if (u.subscriptionStatus !== 'active' || !u.subscriptionExpiresAt) return false;
    const ms = Date.parse(u.subscriptionExpiresAt);
    return Number.isFinite(ms) && ms <= now;
  });
  const pendingVerifs = ctx.artistVerifications.filter((v) => v.status === 'pending');
  const pendingReports = ctx.contentReports.filter((r) => r.status === 'pending');
  const openIncidents = ctx.incidents.filter((i) => !['resolved', 'closed'].includes(i.status));
  const criticalIncidents = openIncidents.filter((i) => i.severity === 'critical' || i.severity === 'high');
  const openPayouts = ctx.artistPayouts.filter((p) =>
    ['requested', 'under_review', 'processing'].includes(p.status)
  );
  const oldPayouts = openPayouts.filter((p) => {
    const ms = timestampToMs(p.createdAt);
    return ms > 0 && now - ms > 72 * 3600 * 1000;
  });
  const expiredCampaigns = ctx.adCampaigns.filter(
    (c) =>
      c.paymentStatus === 'paid' &&
      c.status !== 'completed' &&
      c.status !== 'cancelled' &&
      evaluateCampaignSchedule(c).reason === 'expired'
  );
  const tracksNoCover = ctx.tracks.filter((t) => !t.coverUrl && !t.coverPreview);
  const suspendedNoReason = ctx.users.filter(
    (u) => (u.isSuspended && !u.suspendedReason) || (u.isBlocked && !u.blockedReason)
  );

  switch (agent.checkKey) {
    case 'duplicate_refs':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: duplicateRefs > 0 ? 'action' : 'ok',
        summary:
          duplicateRefs > 0
            ? `${duplicateRefs} référence(s) de paiement en doublon détectée(s). Escalade humaine requise.`
            : 'Aucun doublon de référence détecté dans les paiements enregistrés.',
        count: duplicateRefs,
        escalate: duplicateRefs > 0,
        checkedAt,
      };
    case 'pending_payments':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: pendingPayments.length >= 5 ? 'action' : pendingPayments.length > 0 ? 'warning' : 'ok',
        summary: `${pendingPayments.length} demande(s) de paiement en attente de vérification humaine.`,
        count: pendingPayments.length,
        escalate: pendingPayments.length > 0,
        checkedAt,
      };
    case 'expiring_subs':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: expiringSubs.length > 0 ? 'warning' : 'ok',
        summary: `${expiringSubs.length} abonnement(s) actif(s) expire(nt) sous 7 jours.`,
        count: expiringSubs.length,
        escalate: expiringSubs.length > 0,
        checkedAt,
      };
    case 'expired_subs':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: expiredSubs.length > 0 ? 'action' : 'ok',
        summary: `${expiredSubs.length} abonnement(s) dépassé(s) à passer au statut expiré.`,
        count: expiredSubs.length,
        escalate: expiredSubs.length > 0,
        checkedAt,
      };
    case 'pending_verifs':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: pendingVerifs.length > 0 ? 'warning' : 'ok',
        summary: `${pendingVerifs.length} demande(s) de certification artiste en attente de revue.`,
        count: pendingVerifs.length,
        escalate: pendingVerifs.length > 0,
        checkedAt,
      };
    case 'pending_reports':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: pendingReports.length > 0 ? 'action' : 'ok',
        summary: `${pendingReports.length} signalement(s) à modérer par un humain.`,
        count: pendingReports.length,
        escalate: pendingReports.length > 0,
        checkedAt,
      };
    case 'open_incidents':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: criticalIncidents.length > 0 ? 'action' : openIncidents.length > 0 ? 'warning' : 'ok',
        summary: `${openIncidents.length} incident(s) ouvert(s) dont ${criticalIncidents.length} prioritaire(s).`,
        count: openIncidents.length,
        escalate: criticalIncidents.length > 0,
        checkedAt,
      };
    case 'payout_backlog':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: oldPayouts.length > 0 ? 'action' : openPayouts.length > 0 ? 'warning' : 'ok',
        summary: `${openPayouts.length} reversement(s) en attente (${oldPayouts.length} > 72h). Paiement réservé à l’admin.`,
        count: openPayouts.length,
        escalate: openPayouts.length > 0,
        checkedAt,
      };
    case 'campaign_health':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: expiredCampaigns.length > 0 ? 'warning' : 'ok',
        summary: `${ctx.adCampaigns.length} campagne(s) suivie(s), ${expiredCampaigns.length} à clôturer (échéance atteinte).`,
        count: expiredCampaigns.length,
        escalate: expiredCampaigns.length > 0,
        checkedAt,
      };
    case 'catalog_quality':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: tracksNoCover.length > 0 ? 'warning' : 'ok',
        summary: `${ctx.tracks.length} titre(s) analysé(s), ${tracksNoCover.length} sans pochette personnalisée.`,
        count: tracksNoCover.length,
        escalate: false,
        checkedAt,
      };
    case 'user_health':
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: suspendedNoReason.length > 0 ? 'warning' : 'ok',
        summary: `${ctx.users.length} membre(s) suivi(s), ${suspendedNoReason.length} sanction(s) sans motif renseigné.`,
        count: suspendedNoReason.length,
        escalate: suspendedNoReason.length > 0,
        checkedAt,
      };
    case 'general_audit':
    default: {
      const alerts =
        duplicateRefs + expiredSubs.length + criticalIncidents.length + expiredCampaigns.length;
      return {
        agentId: agent.id,
        agentName: agent.name,
        status: alerts > 0 ? 'warning' : 'ok',
        summary:
          alerts > 0
            ? `Bilan global : ${alerts} point(s) prioritaire(s) à traiter par l’équipe.`
            : 'Bilan global : aucune alerte critique détectée.',
        count: alerts,
        escalate: alerts > 0,
        checkedAt,
      };
    }
  }
}
