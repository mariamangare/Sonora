import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  ShieldCheck,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  PaymentConfig,
  PaymentRequest,
  PlanCategory,
  SubscriptionPlan,
  UserProfile,
} from '../types';
import { formatMoney } from '../utils/mediaStorage';
import { formatTsDate, REQUEST_STATUS_META } from '../utils/financeEngine';

interface SubscriptionsViewProps {
  plans: SubscriptionPlan[];
  paymentConfig: PaymentConfig;
  userProfile: UserProfile | null;
  myRequests: PaymentRequest[];
  onBuyPlan: (plan: SubscriptionPlan) => void;
}

const CYCLE_LABEL: Record<string, string> = {
  monthly: '/ mois',
  yearly: '/ an',
  once: 'unique',
};

const CATEGORY_TABS: { id: PlanCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Toutes les offres' },
  { id: 'boost', label: 'Catalogue Boost (11)' },
  { id: 'auditeur', label: 'Auditeurs' },
  { id: 'artiste', label: 'Artistes & Créateurs' },
  { id: 'label', label: 'Labels & Studios' },
  { id: 'avenir', label: 'À venir' },
];

const STATUS_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  approved: CheckCircle2,
  rejected: XCircle,
};

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  plans,
  paymentConfig,
  userProfile,
  myRequests,
  onBuyPlan,
}) => {
  const [catFilter, setCatFilter] = useState<PlanCategory | 'all'>('all');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan_individual');

  const visiblePlans = useMemo(() => {
    return [...plans]
      .filter((p) => p.isActive)
      .filter((p) => (catFilter === 'all' ? true : (p.category || 'auditeur') === catFilter))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  }, [plans, catFilter]);

  const boostCount = plans.filter((p) => p.isActive && p.category === 'boost').length;
  const selectedPlan =
    plans.find((p) => p.id === selectedPlanId) || visiblePlans[0] || plans[0];

  return (
    <div className="space-y-8 pb-14 max-w-6xl mx-auto">
      {/* Sonora Premium Gold Crown Header matching reference */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#2B1055] via-[#170E2E] to-[#0E091A] border border-[#3B266D] p-6 md:p-9 space-y-5 shadow-[0_20px_50px_rgba(139,45,245,0.22)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[#FFB800] font-bold text-xs">
              <Crown className="w-6 h-6 fill-[#FFB800]" />
              <span>
                Sonora Premium & Boost · Devise : {paymentConfig.currencyName} ({paymentConfig.currencySymbol})
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-white leading-tight">
              Plus de musique. Plus de visibilité.
            </h1>
            <ul className="grid sm:grid-cols-2 gap-2.5 text-sm text-purple-100/90 pt-1">
              {[
                'Écoute gratuite pour tous',
                'Téléchargements hors ligne internes',
                'Qualité audio supérieure HD',
                `${boostCount} offres de Boost disponibles`,
              ].map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#FFB800] text-[#090612] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            {userProfile?.subscriptionStatus === 'active' && (
              <p className="text-sm font-semibold text-[#1DB954] pt-1">
                Offre active : {userProfile.activePlanName} · Crédits Boost :{' '}
                {userProfile.boostCredits ?? userProfile.activeLimits?.boostCredits ?? 0}
              </p>
            )}
          </div>

          {selectedPlan && (
            <div className="bg-[#110B20]/90 border border-[#8B2DF5]/60 rounded-2xl p-5 min-w-[240px] space-y-3 shrink-0">
              <p className="text-xs text-purple-200/60">Offre sélectionnée</p>
              <p className="text-lg font-extrabold text-white truncate">{selectedPlan.name}</p>
              <p className="text-2xl font-mono font-extrabold text-[#FFB800] tabular-nums">
                {selectedPlan.price === 0
                  ? 'Gratuit'
                  : formatMoney(selectedPlan.price, paymentConfig.currencySymbol)}
              </p>
              <button
                onClick={() => onBuyPlan(selectedPlan)}
                className="w-full btn-sunset py-3 px-5 text-sm"
              >
                {selectedPlan.category === 'boost' ? 'Activer ce Boost' : 'Passer à Premium'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORY_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setCatFilter(t.id)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              catFilter === t.id
                ? 'bg-[#8B2DF5] text-white shadow-[0_0_16px_rgba(139,45,245,0.45)]'
                : 'bg-[#17112B] text-purple-100/75 hover:bg-[#241B40]'
            }`}
          >
            {t.id === 'boost' ? `Catalogue Boost (${boostCount})` : t.label}
          </button>
        ))}
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
        {visiblePlans.map((plan) => {
          const isCurrent =
            userProfile?.activePlanId === plan.id && userProfile?.subscriptionStatus === 'active';
          const isSelected = selectedPlan?.id === plan.id;
          const limits = plan.limits;
          return (
            <div
              key={plan.id}
              onClick={() => setSelectedPlanId(plan.id)}
              className={`relative flex flex-col justify-between rounded-2xl p-5 border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-gradient-to-br from-[#2B135E] to-[#130E24] border-[#8B2DF5] shadow-[0_0_28px_rgba(139,45,245,0.28)]'
                  : 'bg-[#130E24] border-[#241B40] hover:border-[#4C3285]'
              }`}
            >
              {plan.isPopular && (
                <span className="absolute -top-3 right-5 px-3 py-0.5 rounded-full bg-[#8B2DF5] text-white text-[11px] font-bold shadow">
                  Populaire
                </span>
              )}

              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-purple-200/55 inline-flex items-center gap-1">
                      {plan.category === 'boost' && <Zap className="w-3.5 h-3.5 text-[#FFB800]" />}
                      {plan.category === 'boost'
                        ? 'Boost'
                        : plan.category === 'avenir'
                          ? 'Bientôt'
                          : plan.category || 'Auditeur'}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        isSelected ? 'border-white bg-[#8B2DF5]' : 'border-purple-200/40'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <h3 className="text-lg font-display font-extrabold text-white">{plan.name}</h3>
                  <p className="text-xs text-purple-200/60 leading-relaxed min-h-[32px]">
                    {plan.tagline}
                  </p>
                </div>

                <div className="py-2.5 border-y border-[#2C2050]">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-extrabold font-mono tabular-nums text-white">
                      {plan.price === 0
                        ? '0'
                        : new Intl.NumberFormat('fr-FR').format(plan.price)}
                    </span>
                    <span className="text-sm font-bold text-[#FFB800]">
                      {paymentConfig.currencySymbol}
                    </span>
                    <span className="text-xs text-purple-200/50 ml-1">
                      {CYCLE_LABEL[plan.billingCycle] || '/ mois'}
                    </span>
                  </div>
                </div>

                {limits && (
                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#0B0716] border border-[#241B40] rounded-xl p-3">
                    <div>
                      <span className="text-purple-200/45 block">Publications/mois</span>
                      <span className="font-mono font-bold text-white tabular-nums">
                        {limits.monthlyUploads >= 999 ? 'Illimité' : limits.monthlyUploads}
                      </span>
                    </div>
                    <div>
                      <span className="text-purple-200/45 block">Crédits Boost</span>
                      <span className="font-mono font-bold text-[#FFB800] tabular-nums">
                        {limits.boostCredits}
                      </span>
                    </div>
                    <div>
                      <span className="text-purple-200/45 block">Stockage / Stats</span>
                      <span className="font-mono text-purple-100 tabular-nums">
                        {limits.storageGb} Go · {limits.analyticsDepth}
                      </span>
                    </div>
                    <div>
                      <span className="text-purple-200/45 block">Analyses IA</span>
                      <span className="font-mono text-purple-100 tabular-nums">
                        {limits.aiInsightsPerMonth}/mois
                      </span>
                    </div>
                  </div>
                )}

                <ul className="space-y-1.5 text-xs text-purple-100/80">
                  {(plan.features || []).map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#FFB800] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-xl bg-[#0B0716] border border-[#241B40] p-2.5 text-[11px] text-purple-200/70 space-y-1">
                  <p>
                    <strong className="text-purple-100">Durée :</strong>{' '}
                    {plan.durationDays
                      ? `${plan.durationDays} jours`
                      : plan.billingCycle === 'yearly'
                        ? '365 jours'
                        : plan.billingCycle === 'once'
                          ? 'Accès ponctuel'
                          : '30 jours'}
                    {' · '}
                    <strong className="text-purple-100">Hors connexion :</strong>{' '}
                    {plan.offlineDownloads
                      ? plan.downloadQuota && plan.downloadQuota > 0
                        ? `${plan.downloadQuota} titres`
                        : 'Inclus'
                      : 'Non inclus'}
                  </p>
                  <p>
                    <strong className="text-purple-100">Expiration :</strong>{' '}
                    {plan.expirationTerms ||
                      (plan.billingCycle === 'once'
                        ? 'À la fin de la campagne.'
                        : 'Suspension des droits hors ligne abonnement à échéance (les achats individuels restent acquis).')}
                  </p>
                  <p>
                    <strong className="text-purple-100">Renouvellement :</strong>{' '}
                    {plan.renewalTerms || 'Manuel avec validation du dépôt (sans prélèvement automatique).'}
                  </p>
                </div>
              </div>

              <div className="pt-5">
                {plan.isUpcoming ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onBuyPlan(plan);
                    }}
                    className="w-full btn-studio py-2.5 text-xs"
                  >
                    Pré-réserver
                  </button>
                ) : plan.price === 0 ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onBuyPlan(plan);
                    }}
                    className="w-full btn-studio py-2.5 text-xs"
                  >
                    {isCurrent ? 'Plan actuel' : 'Inclus gratuitement'}
                  </button>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onBuyPlan(plan);
                    }}
                    className={`w-full py-2.5 px-4 rounded-full font-bold text-xs inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      plan.category === 'boost' || plan.isPopular
                        ? 'btn-sunset'
                        : 'bg-white hover:bg-purple-50 text-[#090612]'
                    }`}
                  >
                    <span>
                      {isCurrent
                        ? 'Renouveler'
                        : plan.category === 'boost'
                          ? 'Activer ce Boost'
                          : 'Passer à Premium'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* How It Works */}
      <section className="bg-[#130E24] border border-[#241B40] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#1DB954]" />
          <h2 className="text-lg font-bold text-white">
            {paymentConfig.instructionsTitle || 'Comment activer vos fonctionnalités ?'}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(paymentConfig.instructionsSteps || []).slice(0, 3).map((step, idx) => (
            <div key={idx} className="space-y-1">
              <p className="text-xs font-mono font-bold text-[#A855F7]">Étape 0{idx + 1}</p>
              <p className="text-sm text-purple-100/75 leading-relaxed">{step}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Submission History */}
      {myRequests.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">Mes demandes de paiement</h2>
          <div className="bg-[#130E24] border border-[#241B40] rounded-2xl divide-y divide-[#241B40]">
            {myRequests.map((req) => {
              const meta = REQUEST_STATUS_META[req.status] || REQUEST_STATUS_META.pending;
              const Icon = STATUS_ICONS[req.status] || Clock;
              return (
                <div
                  key={req.id}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-5 py-4"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      {req.planName} · {formatMoney(req.amount, req.currencySymbol)}
                    </p>
                    <p className="text-xs text-purple-200/60">
                      {req.networkName} · N° dépôt :{' '}
                      <span className="font-mono text-purple-100">{req.senderPhone}</span>
                      {req.referenceCode && (
                        <>
                          {' '}· Réf : <span className="font-mono text-purple-100">{req.referenceCode}</span>
                        </>
                      )}
                      {' '}· {formatTsDate(req.createdAt)}
                    </p>
                    {req.infoRequestNote && (
                      <p className="text-xs text-orange-300 bg-orange-500/10 border border-orange-500/30 rounded-lg px-2.5 py-1.5">
                        Complément demandé : {req.infoRequestNote}
                      </p>
                    )}
                    {req.rejectionReason && (
                      <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
                        Motif du refus : {req.rejectionReason}
                      </p>
                    )}
                    {req.adminNote && (
                      <p className="text-xs text-purple-200/75">Note Sonora : {req.adminNote}</p>
                    )}
                  </div>
                  <div className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border shrink-0 ${meta.bgClass}`}>
                    <Icon className="w-3.5 h-3.5" />
                    <span>{meta.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
