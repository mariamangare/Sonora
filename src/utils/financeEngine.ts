import {
  ArtistPayout,
  CommerceConfig,
  FinancialDispute,
  PaymentRequest,
  PayoutStatus,
  RequestStatus,
  SaleLedgerEntry,
} from '../types';

export function normalizePaymentRef(raw?: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
}

export function timestampToMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof val === 'object' && val !== null) {
    const v = val as { toMillis?: () => number; seconds?: number };
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (typeof v.seconds === 'number') return v.seconds * 1000;
  }
  return 0;
}

export function formatTsDate(val: unknown, includeTime = false): string {
  const ms = timestampToMs(val);
  if (!ms) return '—';
  const d = new Date(ms);
  if (includeTime) {
    return d.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export interface RequestStatusMeta {
  label: string;
  shortLabel: string;
  colorClass: string;
  bgClass: string;
}

export const REQUEST_STATUS_META: Record<RequestStatus, RequestStatusMeta> = {
  submitted: {
    label: 'Soumis',
    shortLabel: 'Soumis',
    colorClass: 'text-sky-300',
    bgClass: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
  },
  pending: {
    label: 'En attente de validation',
    shortLabel: 'En attente',
    colorClass: 'text-[#FFB800]',
    bgClass: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
  },
  verifying: {
    label: 'En vérification',
    shortLabel: 'Vérification',
    colorClass: 'text-purple-300',
    bgClass: 'bg-purple-500/15 border-purple-500/30 text-purple-200',
  },
  needs_info: {
    label: 'Infos complémentaires demandées',
    shortLabel: 'Infos requises',
    colorClass: 'text-orange-300',
    bgClass: 'bg-orange-500/15 border-orange-500/30 text-orange-200',
  },
  escalated: {
    label: 'Transmis au responsable',
    shortLabel: 'Escaladé',
    colorClass: 'text-fuchsia-300',
    bgClass: 'bg-fuchsia-500/15 border-fuchsia-500/30 text-fuchsia-200',
  },
  approved: {
    label: 'Validé · Droits activés',
    shortLabel: 'Validé',
    colorClass: 'text-[#1DB954]',
    bgClass: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
  },
  rejected: {
    label: 'Refusé',
    shortLabel: 'Refusé',
    colorClass: 'text-rose-400',
    bgClass: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
  },
  expired: {
    label: 'Expiré',
    shortLabel: 'Expiré',
    colorClass: 'text-zinc-400',
    bgClass: 'bg-zinc-700/30 border-zinc-600/40 text-zinc-300',
  },
};

export const PAYOUT_STATUS_META: Record<PayoutStatus, RequestStatusMeta> = {
  requested: {
    label: 'Demandé (en attente)',
    shortLabel: 'Demandé',
    colorClass: 'text-amber-300',
    bgClass: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
  },
  under_review: {
    label: 'En vérification financière',
    shortLabel: 'Vérification',
    colorClass: 'text-purple-300',
    bgClass: 'bg-purple-500/15 border-purple-500/30 text-purple-200',
  },
  processing: {
    label: 'En cours de virement manuel',
    shortLabel: 'En cours',
    colorClass: 'text-sky-300',
    bgClass: 'bg-sky-500/15 border-sky-500/30 text-sky-200',
  },
  paid: {
    label: 'Payé (confirmé avec preuve)',
    shortLabel: 'Payé',
    colorClass: 'text-[#1DB954]',
    bgClass: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
  },
  rejected: {
    label: 'Refusé',
    shortLabel: 'Refusé',
    colorClass: 'text-rose-400',
    bgClass: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
  },
  cancelled: {
    label: 'Annulé',
    shortLabel: 'Annulé',
    colorClass: 'text-zinc-400',
    bgClass: 'bg-zinc-700/30 border-zinc-600/40 text-zinc-300',
  },
};

export interface SaleSplitResult {
  grossAmount: number;
  processingFeePct: number;
  processingFeeAmount: number;
  netDistributableAmount: number;
  sonoraSharePct: number;
  artistSharePct: number;
  rightsHolderSharePct: number;
  sonoraAmount: number;
  artistAmount: number;
  rightsHolderAmount: number;
}

export function computeSaleSplit(grossRaw: number, cfg: CommerceConfig): SaleSplitResult {
  const grossAmount = Math.max(0, Math.round(Number(grossRaw) || 0));
  const processingFeePct = Math.max(0, Math.min(30, Number(cfg.processingFeePct) || 0));
  const processingFeeAmount = Math.round((grossAmount * processingFeePct) / 100);
  const netDistributableAmount = Math.max(0, grossAmount - processingFeeAmount);

  const sonoraSharePct = Math.max(0, Math.min(100, Number(cfg.sonoraSharePct) || 0));
  const artistSharePct = Math.max(0, Math.min(100, Number(cfg.artistSharePct) || 0));
  const rightsHolderSharePct = Math.max(0, Math.min(100, Number(cfg.rightsHolderSharePct) || 0));

  const sonoraAmount = Math.round((netDistributableAmount * sonoraSharePct) / 100);
  const artistAmount = Math.round((netDistributableAmount * artistSharePct) / 100);
  const rightsHolderAmount = Math.max(0, netDistributableAmount - sonoraAmount - artistAmount);

  return {
    grossAmount,
    processingFeePct,
    processingFeeAmount,
    netDistributableAmount,
    sonoraSharePct,
    artistSharePct,
    rightsHolderSharePct,
    sonoraAmount,
    artistAmount,
    rightsHolderAmount,
  };
}

export interface ArtistBalanceSummary {
  individualSalesCount: number;
  individualSalesGross: number;
  subscriptionSalesCount: number;
  subscriptionEarnings: number;
  totalGross: number;
  totalFees: number;
  totalSonoraCommission: number;
  totalRightsHolderShare: number;
  totalArtistEarned: number;
  pendingClearanceAmount: number;
  reservedInPayoutRequests: number;
  paidOutTotal: number;
  availableBalance: number;
  pendingBalance: number;
  mySales: SaleLedgerEntry[];
  myPayouts: ArtistPayout[];
}

export function computeArtistBalances(
  artistUid: string | undefined,
  salesLedger: SaleLedgerEntry[],
  payouts: ArtistPayout[]
): ArtistBalanceSummary {
  if (!artistUid) {
    return {
      individualSalesCount: 0,
      individualSalesGross: 0,
      subscriptionSalesCount: 0,
      subscriptionEarnings: 0,
      totalGross: 0,
      totalFees: 0,
      totalSonoraCommission: 0,
      totalRightsHolderShare: 0,
      totalArtistEarned: 0,
      pendingClearanceAmount: 0,
      reservedInPayoutRequests: 0,
      paidOutTotal: 0,
      availableBalance: 0,
      pendingBalance: 0,
      mySales: [],
      myPayouts: [],
    };
  }

  const mySales = salesLedger.filter((s) => s.sellerUid === artistUid);
  const myPayouts = payouts.filter((p) => p.artistUid === artistUid);

  let individualSalesCount = 0;
  let individualSalesGross = 0;
  let subscriptionSalesCount = 0;
  let subscriptionEarnings = 0;
  let totalGross = 0;
  let totalFees = 0;
  let totalSonoraCommission = 0;
  let totalRightsHolderShare = 0;
  let totalArtistEarned = 0;
  let pendingClearanceAmount = 0;

  for (const s of mySales) {
    if (s.settlementStatus === 'refunded') continue;
    totalGross += Number(s.grossAmount) || 0;
    totalFees += Number(s.processingFeeAmount) || 0;
    totalSonoraCommission += Number(s.sonoraAmount) || 0;
    totalRightsHolderShare += Number(s.rightsHolderAmount) || 0;
    const artistAmt = Number(s.artistAmount) || 0;

    if (s.purchaseType === 'track_purchase') {
      individualSalesCount += 1;
      individualSalesGross += Number(s.grossAmount) || 0;
    } else {
      subscriptionSalesCount += 1;
      subscriptionEarnings += artistAmt;
    }

    if (s.settlementStatus === 'pending_clearance' || s.settlementStatus === 'disputed') {
      pendingClearanceAmount += artistAmt;
    } else {
      totalArtistEarned += artistAmt;
    }
  }

  let reservedInPayoutRequests = 0;
  let paidOutTotal = 0;

  for (const p of myPayouts) {
    if (p.status === 'paid') {
      paidOutTotal += Number(p.paidAmount ?? p.requestedAmount) || 0;
    } else if (
      p.status === 'requested' ||
      p.status === 'under_review' ||
      p.status === 'processing'
    ) {
      reservedInPayoutRequests += Number(p.requestedAmount) || 0;
    }
  }

  const availableBalance = Math.max(0, totalArtistEarned - paidOutTotal - reservedInPayoutRequests);
  const pendingBalance = Math.max(0, pendingClearanceAmount + reservedInPayoutRequests);

  return {
    individualSalesCount,
    individualSalesGross,
    subscriptionSalesCount,
    subscriptionEarnings,
    totalGross,
    totalFees,
    totalSonoraCommission,
    totalRightsHolderShare,
    totalArtistEarned,
    pendingClearanceAmount,
    reservedInPayoutRequests,
    paidOutTotal,
    availableBalance,
    pendingBalance,
    mySales,
    myPayouts,
  };
}

export interface DetectedAnomaly {
  id: string;
  severity: 'high' | 'medium';
  type: 'duplicate_ref' | 'amount_mismatch' | 'screenshot_only' | 'payout_ref_dup';
  message: string;
  targetId: string;
}

export function detectPaymentAnomalies(
  requests: PaymentRequest[],
  payouts: ArtistPayout[]
): DetectedAnomaly[] {
  const anomalies: DetectedAnomaly[] = [];
  const refMap = new Map<string, PaymentRequest[]>();

  for (const req of requests) {
    const ref = normalizePaymentRef(req.normalizedRef || req.referenceCode);
    if (ref) {
      const arr = refMap.get(ref) || [];
      arr.push(req);
      refMap.set(ref, arr);
    }

    if (
      typeof req.declaredAmount === 'number' &&
      req.declaredAmount > 0 &&
      Math.round(req.declaredAmount) !== Math.round(req.amount)
    ) {
      anomalies.push({
        id: `anom_amt_${req.id}`,
        severity: 'high',
        type: 'amount_mismatch',
        message: `Écart montant sur ${req.planName} (${req.userEmail}) : déclaré ${req.declaredAmount} vs attendu ${req.amount} ${req.currencySymbol}.`,
        targetId: req.id,
      });
    }

    if (
      req.status !== 'rejected' &&
      req.status !== 'expired' &&
      req.screenshotPreview &&
      !ref
    ) {
      anomalies.push({
        id: `anom_ref_${req.id}`,
        severity: 'medium',
        type: 'screenshot_only',
        message: `Capture seule sans référence de transaction indépendante (${req.userEmail} · ${req.planName}).`,
        targetId: req.id,
      });
    }
  }

  refMap.forEach((list, ref) => {
    if (list.length > 1) {
      anomalies.push({
        id: `anom_dup_${ref}`,
        severity: 'high',
        type: 'duplicate_ref',
        message: `Référence « ${ref} » utilisée sur ${list.length} demandes (${list.map((r) => r.userEmail).join(', ')}).`,
        targetId: list[0].id,
      });
    }
  });

  const payoutRefMap = new Map<string, ArtistPayout[]>();
  for (const p of payouts) {
    const ref = normalizePaymentRef(p.transactionRef);
    if (ref) {
      const arr = payoutRefMap.get(ref) || [];
      arr.push(p);
      payoutRefMap.set(ref, arr);
    }
  }
  payoutRefMap.forEach((list, ref) => {
    if (list.length > 1) {
      anomalies.push({
        id: `anom_pdup_${ref}`,
        severity: 'high',
        type: 'payout_ref_dup',
        message: `Référence de reversement « ${ref} » présente sur ${list.length} paiements artistes.`,
        targetId: list[0].id,
      });
    }
  });

  return anomalies;
}

export function csvCell(value: unknown): string {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFinanceReportCsv(
  salesLedger: SaleLedgerEntry[],
  payouts: ArtistPayout[],
  disputes: FinancialDispute[]
): void {
  const headers = [
    'Section',
    'ID',
    'Date',
    'Libelle',
    'Beneficiaire_ou_Acheteur',
    'Operateur',
    'Reference',
    'Montant_Brut',
    'Frais',
    'Part_Sonora',
    'Part_Artiste',
    'Part_Ayants_Droit',
    'Devise',
    'Statut',
  ];
  const rows: string[] = [headers.map(csvCell).join(',')];

  for (const s of salesLedger) {
    rows.push(
      [
        'VENTE',
        s.id,
        formatTsDate(s.createdAt, true),
        s.itemTitle,
        s.buyerEmail,
        s.operatorName || '',
        s.paymentReference || '',
        s.grossAmount,
        s.processingFeeAmount || 0,
        s.sonoraAmount,
        s.artistAmount,
        s.rightsHolderAmount,
        s.currencySymbol,
        s.settlementStatus || 'available',
      ]
        .map(csvCell)
        .join(',')
    );
  }

  for (const p of payouts) {
    rows.push(
      [
        'REVERSEMENT',
        p.id,
        formatTsDate(p.createdAt, true),
        `Reversement ${p.artistName}`,
        `${p.beneficiaryName} (${p.destinationNumber})`,
        p.operatorName,
        p.transactionRef || '',
        p.paidAmount ?? p.requestedAmount,
        0,
        0,
        p.paidAmount ?? p.requestedAmount,
        0,
        p.currencySymbol,
        p.status,
      ]
        .map(csvCell)
        .join(',')
    );
  }

  for (const d of disputes) {
    rows.push(
      [
        d.type.toUpperCase(),
        d.id,
        formatTsDate(d.createdAt, true),
        d.reason,
        d.userEmail || '',
        '',
        d.referenceCode || '',
        d.amount,
        0,
        0,
        0,
        0,
        d.currencySymbol,
        d.status,
      ]
        .map(csvCell)
        .join(',')
    );
  }

  downloadTextFile(
    `sonora-rapport-financier-${new Date().toISOString().slice(0, 10)}.csv`,
    '\uFEFF' + rows.join('\n'),
    'text/csv;charset=utf-8;'
  );
}
