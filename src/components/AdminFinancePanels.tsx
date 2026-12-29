import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileSearch,
  History,
  ImagePlus,
  Plus,
  Scale,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import {
  ArtistPayout,
  CommerceConfig,
  DisputeStatus,
  DisputeType,
  FinancialAuditLog,
  FinancialDispute,
  PaymentRequest,
  PayoutStatus,
  SaleLedgerEntry,
} from '../types';
import { compressImageToDataUrl, formatMoney } from '../utils/mediaStorage';
import {
  detectPaymentAnomalies,
  exportFinanceReportCsv,
  formatTsDate,
  normalizePaymentRef,
  PAYOUT_STATUS_META,
  timestampToMs,
} from '../utils/financeEngine';

/* ------------------------- 1. MANUAL ARTIST PAYOUTS ------------------------- */
export const AdminPayoutsPanel: React.FC<{
  payouts: ArtistPayout[];
  commerceConfig: CommerceConfig;
  currencySymbol: string;
  canManageFinance: boolean;
  onProcessPayout: (
    payout: ArtistPayout,
    patch: {
      status: PayoutStatus;
      paidAmount?: number;
      paidDate?: string;
      beneficiaryName?: string;
      destinationNumber?: string;
      transactionRef?: string;
      proofImagePreview?: string;
      proofFileName?: string;
      adminNote?: string;
      rejectionReason?: string;
    }
  ) => Promise<void>;
}> = ({ payouts, commerceConfig, currencySymbol, canManageFinance, onProcessPayout }) => {
  const [filter, setFilter] = useState<PayoutStatus | 'all'>('all');
  const [activePayout, setActivePayout] = useState<ArtistPayout | null>(null);
  const [paidAmount, setPaidAmount] = useState('');
  const [paidDate, setPaidDate] = useState(new Date().toISOString().slice(0, 10));
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [destinationNumber, setDestinationNumber] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [proofImagePreview, setProofImagePreview] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openModal = (p: ArtistPayout) => {
    setActivePayout(p);
    setPaidAmount(String(p.paidAmount ?? p.requestedAmount));
    setPaidDate(p.paidDate || new Date().toISOString().slice(0, 10));
    setBeneficiaryName(p.beneficiaryName);
    setDestinationNumber(p.destinationNumber);
    setTransactionRef(p.transactionRef || '');
    setProofImagePreview(p.proofImagePreview || '');
    setProofFileName(p.proofFileName || '');
    setAdminNote(p.adminNote || '');
    setRejectionReason(p.rejectionReason || '');
    setError('');
  };

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file, 960, 0.72);
      setProofImagePreview(compressed);
      setProofFileName(file.name.slice(0, 150));
    } catch {
      setError('Impossible de traiter cette preuve image.');
    }
  };

  const duplicatePayoutRef = useMemo(() => {
    const norm = normalizePaymentRef(transactionRef);
    if (!norm || !activePayout) return null;
    return (
      payouts.find(
        (p) => p.id !== activePayout.id && normalizePaymentRef(p.transactionRef) === norm
      ) || null
    );
  }, [payouts, transactionRef, activePayout]);

  const handleTransition = async (targetStatus: PayoutStatus) => {
    if (!activePayout) return;
    if (!canManageFinance) {
      setError('Action réservée aux rôles Super Admin et Agent financier.');
      return;
    }
    setError('');

    if (targetStatus === 'rejected' && rejectionReason.trim().length < 5) {
      setError('Indiquez un motif de refus clair (au moins 5 caractères).');
      return;
    }

    if (targetStatus === 'paid') {
      const amt = Number(paidAmount) || 0;
      if (amt <= 0) {
        setError('Le montant payé doit être supérieur à 0.');
        return;
      }
      if (!paidDate || paidDate.trim().length < 6) {
        setError('Indiquez la date effective du paiement.');
        return;
      }
      if (beneficiaryName.trim().length < 2) {
        setError('Vérifiez et renseignez le nom du bénéficiaire.');
        return;
      }
      if (destinationNumber.trim().length < 4) {
        setError('Vérifiez et renseignez le numéro de destination.');
        return;
      }
      if (transactionRef.trim().length < 3) {
        setError('La référence de transaction du virement est obligatoire.');
        return;
      }
      if (duplicatePayoutRef) {
        setError(
          `Double paiement bloqué : cette référence est déjà utilisée pour ${duplicatePayoutRef.artistName}.`
        );
        return;
      }
      if (!proofImagePreview || proofImagePreview.length < 20) {
        setError('Une capture de preuve de reversement est obligatoire avant de marquer « Payé ».');
        return;
      }
    }

    setSaving(true);
    try {
      await onProcessPayout(activePayout, {
        status: targetStatus,
        paidAmount: targetStatus === 'paid' ? Math.round(Number(paidAmount) || 0) : undefined,
        paidDate: paidDate.trim(),
        beneficiaryName: beneficiaryName.trim(),
        destinationNumber: destinationNumber.trim(),
        transactionRef: transactionRef.trim(),
        proofImagePreview,
        proofFileName,
        adminNote: adminNote.trim(),
        rejectionReason: rejectionReason.trim(),
      });
      setActivePayout(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du traitement.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = payouts.filter((p) => (filter === 'all' ? true : p.status === filter));
  const pendingTotal = payouts
    .filter((p) => ['requested', 'under_review', 'processing'].includes(p.status))
    .reduce((sum, p) => sum + (Number(p.requestedAmount) || 0), 0);
  const paidTotal = payouts
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + (Number(p.paidAmount ?? p.requestedAmount) || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Banknote className="w-5 h-5 text-[#1DB954]" />
            Reversements manuels aux artistes
          </h2>
          <p className="text-xs text-purple-200/60 mt-1">
            Délai affiché aux artistes :{' '}
            <strong className="text-purple-100">
              {commerceConfig.payoutDelayLabel || '2 à 5 jours ouvrés après vérification'}
            </strong>
            . Le statut « Payé » est strictement bloqué sans preuve, référence unique, date et montant confirmés.
          </p>
        </div>
        {!canManageFinance && (
          <span className="inline-flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-1.5">
            <ShieldAlert className="w-4 h-4" />
            Lecture seule (rôle Support)
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
          <p className="text-xs text-purple-200/60">Demandes totales</p>
          <p className="text-2xl font-mono font-extrabold text-white mt-1 tabular-nums">
            {payouts.length}
          </p>
        </div>
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
          <p className="text-xs text-purple-200/60">Reversements en cours</p>
          <p className="text-2xl font-mono font-extrabold text-[#FFB800] mt-1 tabular-nums">
            {formatMoney(pendingTotal, currencySymbol)}
          </p>
        </div>
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
          <p className="text-xs text-purple-200/60">Total déjà versé (avec preuve)</p>
          <p className="text-2xl font-mono font-extrabold text-[#1DB954] mt-1 tabular-nums">
            {formatMoney(paidTotal, currencySymbol)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'requested', 'under_review', 'processing', 'paid', 'rejected', 'cancelled'] as (PayoutStatus | 'all')[]).map(
          (st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === st ? 'bg-white text-black' : 'bg-[#130E24] text-purple-200/70 hover:text-white border border-[#241B40]'
              }`}
            >
              {st === 'all' ? 'Tous' : PAYOUT_STATUS_META[st].shortLabel}
            </button>
          )
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-10 text-center text-sm text-purple-200/60">
          Aucune demande de reversement dans cette catégorie.
        </div>
      ) : (
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl divide-y divide-[#241B40]">
          {filtered.map((p) => {
            const meta = PAYOUT_STATUS_META[p.status] || PAYOUT_STATUS_META.requested;
            return (
              <div
                key={p.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-bold text-white">
                    {p.artistName}{' '}
                    <span className="text-xs font-normal text-purple-200/50">· {p.artistEmail}</span>
                  </p>
                  <p className="text-xs text-purple-100">
                    <span className="font-mono font-bold text-[#1DB954]">
                      {formatMoney(p.paidAmount ?? p.requestedAmount, p.currencySymbol)}
                    </span>{' '}
                    · {p.operatorName} → <span className="font-mono">{p.destinationNumber}</span> ({p.beneficiaryName})
                  </p>
                  <p className="text-[11px] text-purple-200/55">
                    Demandé le {formatTsDate(p.createdAt, true)}
                    {p.transactionRef ? ` · Réf : ${p.transactionRef}` : ''}
                    {p.paidDate ? ` · Payé le ${p.paidDate}` : ''}
                    {p.proofImagePreview ? ' · Preuve jointe' : ''}
                  </p>
                  {p.rejectionReason && (
                    <p className="text-[11px] text-rose-300">Motif refus : {p.rejectionReason}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${meta.bgClass}`}>
                    {meta.shortLabel}
                  </span>
                  <button
                    onClick={() => openModal(p)}
                    className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold cursor-pointer"
                  >
                    Traiter
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activePayout && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#130E24] border border-[#322658] rounded-2xl p-6 space-y-4 relative my-8">
            <button
              type="button"
              onClick={() => setActivePayout(null)}
              className="absolute top-4 right-4 text-purple-200/60 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs text-[#1DB954] font-semibold">Traitement du reversement artiste</p>
              <h3 className="text-xl font-bold text-white mt-0.5">
                {activePayout.artistName} · {formatMoney(activePayout.requestedAmount, activePayout.currencySymbol)}
              </h3>
              <p className="text-xs text-purple-200/60">
                Opérateur : {activePayout.operatorName} · {activePayout.artistEmail}
              </p>
            </div>

            {activePayout.artistNote && (
              <div className="p-3 rounded-xl bg-[#0B0716] border border-[#241B40] text-xs text-purple-100">
                Note de l’artiste : {activePayout.artistNote}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-purple-200/70">Bénéficiaire vérifié *</span>
                <input
                  value={beneficiaryName}
                  onChange={(e) => setBeneficiaryName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-purple-200/70">Numéro de destination vérifié *</span>
                <input
                  value={destinationNumber}
                  onChange={(e) => setDestinationNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] font-mono text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-purple-200/70">Montant effectivement payé ({activePayout.currencySymbol}) *</span>
                <input
                  type="number"
                  min={0}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] font-mono text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-purple-200/70">Date effective du paiement *</span>
                <input
                  type="date"
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
                />
              </label>
            </div>

            <label className="space-y-1 text-xs block">
              <span className="text-purple-200/70">Référence de transaction du virement (unique) *</span>
              <input
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="Ex : WV-20261227-98234"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] font-mono text-white"
              />
              {duplicatePayoutRef && (
                <p className="text-rose-400 font-semibold mt-1">
                  Référence déjà utilisée pour {duplicatePayoutRef.artistName} — double paiement bloqué.
                </p>
              )}
            </label>

            <div className="space-y-1.5 text-xs">
              <span className="text-purple-200/70 block">Capture / reçu de confirmation du virement * (requis pour « Payé »)</span>
              <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-[#3B266D] hover:border-[#1DB954] rounded-xl p-4 bg-[#0B0716] cursor-pointer">
                <input type="file" accept="image/*" onChange={handleUploadProof} className="hidden" />
                {proofImagePreview ? (
                  <img
                    src={proofImagePreview}
                    alt="Preuve de versement"
                    className="max-h-44 object-contain rounded-lg"
                  />
                ) : (
                  <>
                    <ImagePlus className="w-5 h-5 text-[#1DB954]" />
                    <span className="text-purple-200/60">Importer le reçu de paiement (JPG, PNG)</span>
                  </>
                )}
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Note interne finance (optionnel)"
                className="px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
              />
              <input
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Motif en cas de refus (obligatoire pour refuser)"
                className="px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
              />
            </div>

            {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving || !canManageFinance}
                onClick={() => handleTransition('under_review')}
                className="px-3.5 py-2 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-200 text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                En vérification
              </button>
              <button
                type="button"
                disabled={saving || !canManageFinance}
                onClick={() => handleTransition('processing')}
                className="px-3.5 py-2 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-200 text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                En cours de virement
              </button>
              <button
                type="button"
                disabled={saving || !canManageFinance}
                onClick={() => handleTransition('rejected')}
                className="px-4 py-2 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                Refuser
              </button>
              <button
                type="button"
                disabled={saving || !canManageFinance || Boolean(duplicatePayoutRef)}
                onClick={() => handleTransition('paid')}
                className="px-5 py-2 rounded-full bg-[#1DB954] text-black text-xs font-extrabold cursor-pointer disabled:opacity-40"
              >
                Confirmer « Payé »
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ------------------------- 2. FINANCIAL REPORTS & ANOMALIES ------------------------- */
export const AdminFinanceReportsPanel: React.FC<{
  requests: PaymentRequest[];
  salesLedger: SaleLedgerEntry[];
  payouts: ArtistPayout[];
  disputes: FinancialDispute[];
  currencySymbol: string;
  canExport: boolean;
}> = ({ requests, salesLedger, payouts, disputes, currencySymbol, canExport }) => {
  const [period, setPeriod] = useState<'all' | '7d' | '30d' | '90d'>('all');
  const [operatorFilter, setOperatorFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const operators = useMemo(() => {
    const set = new Set<string>();
    requests.forEach((r) => r.networkName && set.add(r.networkName));
    salesLedger.forEach((s) => s.operatorName && set.add(s.operatorName));
    return Array.from(set).sort();
  }, [requests, salesLedger]);

  const cutoffMs = useMemo(() => {
    if (period === 'all') return 0;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    return Date.now() - days * 24 * 60 * 60 * 1000;
  }, [period]);

  const filteredReqs = useMemo(
    () =>
      requests.filter((r) => {
        if (cutoffMs && timestampToMs(r.createdAt) < cutoffMs) return false;
        if (operatorFilter !== 'all' && r.networkName !== operatorFilter) return false;
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        return true;
      }),
    [requests, cutoffMs, operatorFilter, statusFilter]
  );

  const filteredSales = useMemo(
    () =>
      salesLedger.filter((s) => {
        if (cutoffMs && timestampToMs(s.createdAt) < cutoffMs) return false;
        if (operatorFilter !== 'all' && (s.operatorName || '') !== operatorFilter) return false;
        return true;
      }),
    [salesLedger, cutoffMs, operatorFilter]
  );

  const filteredPayouts = useMemo(
    () =>
      payouts.filter((p) => {
        if (cutoffMs && timestampToMs(p.createdAt) < cutoffMs) return false;
        if (operatorFilter !== 'all' && p.operatorName !== operatorFilter) return false;
        return true;
      }),
    [payouts, cutoffMs, operatorFilter]
  );

  const kpis = useMemo(() => {
    const totalValidated = filteredSales
      .filter((s) => s.settlementStatus !== 'refunded')
      .reduce((acc, s) => acc + (Number(s.grossAmount) || 0), 0);
    const totalPending = filteredReqs
      .filter((r) => ['submitted', 'pending', 'verifying', 'needs_info', 'escalated'].includes(r.status))
      .reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
    const sonoraCommissions = filteredSales
      .filter((s) => s.settlementStatus !== 'refunded')
      .reduce((acc, s) => acc + (Number(s.sonoraAmount) || 0), 0);
    const processingFees = filteredSales
      .filter((s) => s.settlementStatus !== 'refunded')
      .reduce((acc, s) => acc + (Number(s.processingFeeAmount) || 0), 0);
    const artistEarned = filteredSales
      .filter((s) => s.settlementStatus !== 'refunded')
      .reduce((acc, s) => acc + (Number(s.artistAmount) || 0), 0);
    const payoutsPending = filteredPayouts
      .filter((p) => ['requested', 'under_review', 'processing'].includes(p.status))
      .reduce((acc, p) => acc + (Number(p.requestedAmount) || 0), 0);
    const payoutsPaid = filteredPayouts
      .filter((p) => p.status === 'paid')
      .reduce((acc, p) => acc + (Number(p.paidAmount ?? p.requestedAmount) || 0), 0);
    const artistOwedNet = Math.max(0, artistEarned - payoutsPaid);
    const refundsTotal = disputes
      .filter((d) => d.type === 'refund' && (d.status === 'refunded' || d.status === 'resolved'))
      .reduce((acc, d) => acc + (Number(d.amount) || 0), 0);

    return {
      totalValidated,
      totalPending,
      sonoraCommissions,
      processingFees,
      artistEarned,
      artistOwedNet,
      payoutsPending,
      payoutsPaid,
      refundsTotal,
    };
  }, [filteredReqs, filteredSales, filteredPayouts, disputes]);

  const anomalies = useMemo(
    () => detectPaymentAnomalies(requests, payouts),
    [requests, payouts]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#A855F7]" />
            Rapports Financiers & Détection d’Anomalies
          </h2>
          <p className="text-xs text-purple-200/60 mt-0.5">
            Chiffres calculés exclusivement à partir des transactions, ventes validées, reversements et litiges enregistrés dans la base.
          </p>
        </div>
        <button
          disabled={!canExport}
          onClick={() => exportFinanceReportCsv(filteredSales, filteredPayouts, disputes)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1DB954] text-black font-bold text-xs cursor-pointer disabled:opacity-40"
        >
          <Download className="w-4 h-4" />
          Exporter CSV sécurisé
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 bg-[#130E24] border border-[#241B40] rounded-2xl p-3.5">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as 'all' | '7d' | '30d' | '90d')}
          className="px-3 py-1.5 rounded-lg bg-[#0B0716] border border-[#2C2050] text-xs text-white"
        >
          <option value="all">Toute période</option>
          <option value="7d">7 derniers jours</option>
          <option value="30d">30 derniers jours</option>
          <option value="90d">90 derniers jours</option>
        </select>
        <select
          value={operatorFilter}
          onChange={(e) => setOperatorFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-[#0B0716] border border-[#2C2050] text-xs text-white"
        >
          <option value="all">Tous opérateurs</option>
          {operators.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-[#0B0716] border border-[#2C2050] text-xs text-white"
        >
          <option value="all">Tous statuts demandes</option>
          <option value="submitted">Soumis</option>
          <option value="pending">En attente</option>
          <option value="verifying">En vérification</option>
          <option value="needs_info">Infos requises</option>
          <option value="escalated">Escaladé</option>
          <option value="approved">Validé</option>
          <option value="rejected">Refusé</option>
          <option value="expired">Expiré</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total validé (encaissé)', value: kpis.totalValidated, color: 'text-[#1DB954]' },
          { label: 'Paiements en attente', value: kpis.totalPending, color: 'text-[#FFB800]' },
          { label: 'Commissions Sonora', value: kpis.sonoraCommissions, color: 'text-[#A855F7]' },
          { label: 'Frais de traitement', value: kpis.processingFees, color: 'text-sky-300' },
          { label: 'Dû aux artistes (net)', value: kpis.artistOwedNet, color: 'text-emerald-300' },
          { label: 'Reversements en cours', value: kpis.payoutsPending, color: 'text-orange-300' },
          { label: 'Reversements payés', value: kpis.payoutsPaid, color: 'text-white' },
          { label: 'Remboursements validés', value: kpis.refundsTotal, color: 'text-rose-300' },
        ].map((card) => (
          <div key={card.label} className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
            <p className="text-[11px] text-purple-200/60">{card.label}</p>
            <p className={`text-lg md:text-xl font-mono font-extrabold tabular-nums mt-1 ${card.color}`}>
              {formatMoney(card.value, currencySymbol)}
            </p>
          </div>
        ))}
      </div>

      {/* Anomaly Detection */}
      <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <FileSearch className="w-4 h-4 text-[#FFB800]" />
          Anomalies détectées automatiquement ({anomalies.length})
        </h3>
        {anomalies.length === 0 ? (
          <p className="text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Aucune anomalie détectée (pas de doublon de référence, pas d’écart montant).
          </p>
        ) : (
          <div className="space-y-2">
            {anomalies.map((a) => (
              <div
                key={a.id}
                className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                  a.severity === 'high'
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{a.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------- 3. DISPUTES, REFUNDS & AUDIT LOG ------------------------- */
export const AdminDisputesAuditPanel: React.FC<{
  disputes: FinancialDispute[];
  auditLogs: FinancialAuditLog[];
  salesLedger: SaleLedgerEntry[];
  currencySymbol: string;
  canManageFinance: boolean;
  onCreateDispute: (payload: {
    type: DisputeType;
    amount: number;
    reason: string;
    userEmail?: string;
    referenceCode?: string;
    saleLedgerId?: string;
    markSaleStatus?: 'disputed' | 'refunded';
  }) => Promise<void>;
  onUpdateDispute: (
    dispute: FinancialDispute,
    status: DisputeStatus,
    resolutionNote: string,
    markSaleStatus?: 'available' | 'disputed' | 'refunded'
  ) => Promise<void>;
}> = ({
  disputes,
  auditLogs,
  salesLedger,
  currencySymbol,
  canManageFinance,
  onCreateDispute,
  onUpdateDispute,
}) => {
  const [type, setType] = useState<DisputeType>('refund');
  const [saleLedgerId, setSaleLedgerId] = useState('');
  const [amount, setAmount] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || !canManageFinance) return;
    setSubmitting(true);
    try {
      await onCreateDispute({
        type,
        amount: Math.max(0, Number(amount) || 0),
        reason: reason.trim(),
        userEmail: userEmail.trim() || undefined,
        referenceCode: referenceCode.trim() || undefined,
        saleLedgerId: saleLedgerId || undefined,
        markSaleStatus: saleLedgerId ? (type === 'refund' ? 'refunded' : 'disputed') : undefined,
      });
      setAmount('');
      setReason('');
      setUserEmail('');
      setReferenceCode('');
      setSaleLedgerId('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Scale className="w-5 h-5 text-amber-300" />
          Litiges, Remboursements, Rapprochements & Journal d’Audit
        </h2>
        <p className="text-xs text-purple-200/60 mt-1">
          Toutes les actions financières sensibles sont conservées de manière immuable dans le journal d’audit.
        </p>
      </div>

      {canManageFinance && (
        <form
          onSubmit={handleCreate}
          className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-3"
        >
          <p className="text-sm font-bold text-white">Enregistrer un litige / remboursement / rapprochement</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as DisputeType)}
              className="px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
            >
              <option value="refund">Remboursement</option>
              <option value="dispute">Litige / réclamation</option>
              <option value="reconciliation">Rapprochement de relevé</option>
            </select>
            <select
              value={saleLedgerId}
              onChange={(e) => {
                const id = e.target.value;
                setSaleLedgerId(id);
                const s = salesLedger.find((x) => x.id === id);
                if (s) {
                  setAmount(String(s.grossAmount));
                  setUserEmail(s.buyerEmail);
                  setReferenceCode(s.paymentReference || '');
                }
              }}
              className="px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
            >
              <option value="">Vente liée (optionnel)</option>
              {salesLedger.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.itemTitle} — {formatMoney(s.grossAmount, s.currencySymbol)} ({s.buyerEmail})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Montant (${currencySymbol})`}
              className="px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] font-mono text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="E-mail concerné (optionnel)"
              className="px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-white"
            />
            <input
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              placeholder="Référence opérateur / relevé (optionnel)"
              className="px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] font-mono text-white"
            />
          </div>
          <textarea
            rows={2}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motif détaillé du dossier *"
            className="w-full px-3 py-2 rounded-lg bg-[#0B0716] border border-[#2C2050] text-xs text-white resize-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1DB954] text-black font-bold text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ouvrir le dossier
          </button>
        </form>
      )}

      {/* Disputes List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white">Dossiers enregistrés ({disputes.length})</h3>
        {disputes.length === 0 ? (
          <p className="text-xs text-purple-200/55 bg-[#130E24] border border-[#241B40] rounded-2xl p-5">
            Aucun litige, remboursement ni écart de rapprochement ouvert.
          </p>
        ) : (
          <div className="space-y-2.5">
            {disputes.map((d) => (
              <div
                key={d.id}
                className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">
                      {d.type === 'refund'
                        ? 'Remboursement'
                        : d.type === 'reconciliation'
                          ? 'Rapprochement'
                          : 'Litige'}{' '}
                      · <span className="font-mono text-[#FFB800]">{formatMoney(d.amount, d.currencySymbol)}</span>
                    </p>
                    <p className="text-xs text-purple-100/85 mt-0.5">{d.reason}</p>
                    <p className="text-[11px] text-purple-200/50 mt-0.5">
                      {d.userEmail || '—'}{d.referenceCode ? ` · Réf : ${d.referenceCode}` : ''} · {formatTsDate(d.createdAt, true)}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-white">
                    {d.status}
                  </span>
                </div>
                {d.resolutionNote && (
                  <p className="text-xs text-emerald-300">Résolution : {d.resolutionNote}</p>
                )}
                {canManageFinance && d.status !== 'resolved' && d.status !== 'refunded' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      value={notes[d.id] || ''}
                      onChange={(e) => setNotes({ ...notes, [d.id]: e.target.value })}
                      placeholder="Note de résolution..."
                      className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-[#0B0716] border border-[#2C2050] text-xs text-white"
                    />
                    <button
                      onClick={() => onUpdateDispute(d, 'resolved', notes[d.id] || 'Résolu', 'available')}
                      className="px-3 py-1.5 rounded-full bg-[#1DB954] text-black text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                      Résoudre
                    </button>
                    {d.type === 'refund' && (
                      <button
                        onClick={() => onUpdateDispute(d, 'refunded', notes[d.id] || 'Remboursement effectué', 'refunded')}
                        className="px-3 py-1.5 rounded-full bg-sky-500/20 text-sky-200 border border-sky-500/40 text-xs font-bold cursor-pointer"
                      >
                        Marquer remboursé
                      </button>
                    )}
                    <button
                      onClick={() => onUpdateDispute(d, 'rejected', notes[d.id] || 'Rejeté après examen', 'available')}
                      className="px-3 py-1.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5 inline mr-1" />
                      Rejeter
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Immutable Audit Log */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <History className="w-4 h-4 text-[#A855F7]" />
          Journal d’audit financier immuable ({auditLogs.length})
        </h3>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-purple-200/55 bg-[#130E24] border border-[#241B40] rounded-2xl p-5">
            Aucune opération auditée pour le moment.
          </p>
        ) : (
          <div className="bg-[#130E24] border border-[#241B40] rounded-2xl divide-y divide-[#241B40] max-h-96 overflow-y-auto sonora-scroll">
            {auditLogs.map((log) => (
              <div key={log.id} className="px-4 py-3 text-xs flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-white font-semibold">{log.summary}</p>
                  <p className="text-[11px] text-purple-200/55">
                    {log.action} · {log.actorEmail} · {log.targetType} ({log.targetId})
                  </p>
                </div>
                <span className="text-[11px] font-mono text-purple-200/50 inline-flex items-center gap-1 shrink-0">
                  <Clock className="w-3 h-3" />
                  {formatTsDate(log.createdAt, true)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
