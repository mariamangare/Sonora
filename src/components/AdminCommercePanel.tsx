import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Coins, Save, ShieldCheck } from 'lucide-react';
import { CommerceConfig, SaleLedgerEntry } from '../types';
import { formatMoney } from '../utils/mediaStorage';
import { computeSaleSplit, formatTsDate } from '../utils/financeEngine';

interface AdminCommercePanelProps {
  commerceConfig: CommerceConfig;
  salesLedger: SaleLedgerEntry[];
  currencySymbol: string;
  onSaveCommerceConfig: (cfg: CommerceConfig) => Promise<void>;
}

export const AdminCommercePanel: React.FC<AdminCommercePanelProps> = ({
  commerceConfig,
  salesLedger,
  currencySymbol,
  onSaveCommerceConfig,
}) => {
  const [draft, setDraft] = useState<CommerceConfig>(commerceConfig);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(commerceConfig);
  }, [commerceConfig]);

  const totalPct =
    (Number(draft.sonoraSharePct) || 0) +
    (Number(draft.artistSharePct) || 0) +
    (Number(draft.rightsHolderSharePct) || 0);

  const samplePrice = Math.max(Number(draft.minTrackPrice) || 500, 1000);
  const sampleSplit = computeSaleSplit(samplePrice, draft);

  const fundTotals = salesLedger.reduce(
    (acc, s) => {
      if (s.settlementStatus === 'refunded') {
        acc.refunded += Number(s.grossAmount) || 0;
        return acc;
      }
      acc.sonoraFunds += Number(s.sonoraAmount) || 0;
      acc.processingFees += Number(s.processingFeeAmount) || 0;
      acc.artistOwed += Number(s.artistAmount) || 0;
      acc.rightsOwed += Number(s.rightsHolderAmount) || 0;
      return acc;
    },
    { sonoraFunds: 0, processingFees: 0, artistOwed: 0, rightsOwed: 0, refunded: 0 }
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalPct !== 100) return;
    setSaving(true);
    try {
      await onSaveCommerceConfig({
        ...draft,
        minTrackPrice: Math.max(0, Number(draft.minTrackPrice) || 0),
        maxTrackPrice: Math.max(Number(draft.minTrackPrice) || 0, Number(draft.maxTrackPrice) || 0),
        processingFeePct: Math.max(0, Math.min(30, Number(draft.processingFeePct) || 0)),
        sonoraSharePct: Math.max(0, Math.min(100, Number(draft.sonoraSharePct) || 0)),
        artistSharePct: Math.max(0, Math.min(100, Number(draft.artistSharePct) || 0)),
        rightsHolderSharePct: Math.max(0, Math.min(100, Number(draft.rightsHolderSharePct) || 0)),
        payoutThreshold: Math.max(0, Number(draft.payoutThreshold) || 0),
        payoutDelayLabel: (draft.payoutDelayLabel || '').trim().slice(0, 120),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Coins className="w-5 h-5 text-[#FFB800]" />
          Prix, Commissions & Grand Livre des Ventes
        </h2>
        <p className="text-xs text-purple-200/60 mt-1">
          Les modifications s’appliquent uniquement aux opérations futures. Les anciennes ventes conservent définitivement leurs pourcentages et conditions initiaux.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#130E24] border border-[#241B40] rounded-2xl p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-purple-200/70">Prix minimum titre ({currencySymbol})</span>
            <input
              type="number"
              min={0}
              value={draft.minTrackPrice}
              onChange={(e) => setDraft({ ...draft, minTrackPrice: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-white tabular-nums"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-purple-200/70">Prix maximum titre ({currencySymbol})</span>
            <input
              type="number"
              min={0}
              value={draft.maxTrackPrice}
              onChange={(e) => setDraft({ ...draft, maxTrackPrice: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-white tabular-nums"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-purple-200/70">Seuil de versement ({currencySymbol})</span>
            <input
              type="number"
              min={0}
              value={draft.payoutThreshold}
              onChange={(e) => setDraft({ ...draft, payoutThreshold: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-white tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-purple-200/70">Part Sonora (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.sonoraSharePct}
              onChange={(e) => setDraft({ ...draft, sonoraSharePct: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-white tabular-nums"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-purple-200/70">Part Artiste (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.artistSharePct}
              onChange={(e) => setDraft({ ...draft, artistSharePct: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-white tabular-nums"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-purple-200/70">Part Ayants droit (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.rightsHolderSharePct}
              onChange={(e) => setDraft({ ...draft, rightsHolderSharePct: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-white tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-purple-200/70">Frais de traitement Mobile Money (%)</span>
            <input
              type="number"
              min={0}
              max={30}
              step="0.5"
              value={draft.processingFeePct ?? 0}
              onChange={(e) => setDraft({ ...draft, processingFeePct: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-white tabular-nums"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-purple-200/70">Délai estimé de reversement artiste</span>
            <input
              type="text"
              value={draft.payoutDelayLabel ?? ''}
              onChange={(e) => setDraft({ ...draft, payoutDelayLabel: e.target.value })}
              placeholder="Ex : 2 à 5 jours ouvrés après vérification"
              className="w-full px-3 py-2 rounded-xl bg-[#0D081C] border border-[#2C2050] text-white"
            />
          </label>
        </div>

        <div
          className={`rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2 border ${
            totalPct === 100
              ? 'bg-[#1DB954]/10 border-[#1DB954]/30 text-emerald-100'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          <span>
            Total répartition nette : <strong className="font-mono">{totalPct}%</strong>{' '}
            {totalPct !== 100 ? '(doit être exactement 100%)' : '— Valide'}
          </span>
          <span className="font-mono text-[11px]">
            Exemple {formatMoney(samplePrice, currencySymbol)} : Frais {formatMoney(sampleSplit.processingFeeAmount, currencySymbol)} · Net {formatMoney(sampleSplit.netDistributableAmount, currencySymbol)} → Sonora {formatMoney(sampleSplit.sonoraAmount, currencySymbol)} · Artiste {formatMoney(sampleSplit.artistAmount, currencySymbol)} · Ayants droit {formatMoney(sampleSplit.rightsHolderAmount, currencySymbol)}
          </span>
        </div>

        <label className="flex items-center gap-2.5 text-xs text-purple-100 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.requireCertifiedForSale}
            onChange={(e) => setDraft({ ...draft, requireCertifiedForSale: e.target.checked })}
            className="accent-[#1DB954] w-4 h-4"
          />
          <ShieldCheck className="w-4 h-4 text-[#1DB954]" />
          Exiger la certification officielle de l’artiste pour activer la vente payante (l’écoute gratuite reste ouverte à tous)
        </label>

        <label className="space-y-1 text-xs block">
          <span className="text-purple-200/70">Conditions commerciales applicables aux ventes futures</span>
          <textarea
            rows={3}
            value={draft.commercialTerms}
            onChange={(e) => setDraft({ ...draft, commercialTerms: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-xs text-white resize-none"
          />
        </label>

        <button
          type="submit"
          disabled={saving || totalPct !== 100}
          className="btn-sunset px-6 py-2.5 text-xs inline-flex items-center gap-2 disabled:opacity-40"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Enregistrement...' : 'Enregistrer les règles commerciales'}
        </button>
      </form>

      {/* Separation des fonds */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
          <p className="text-[11px] text-purple-200/60">Fonds Sonora (commissions)</p>
          <p className="text-lg font-mono font-extrabold text-[#A855F7] mt-1 tabular-nums">
            {formatMoney(fundTotals.sonoraFunds, currencySymbol)}
          </p>
        </div>
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
          <p className="text-[11px] text-purple-200/60">Frais de traitement</p>
          <p className="text-lg font-mono font-extrabold text-sky-300 mt-1 tabular-nums">
            {formatMoney(fundTotals.processingFees, currencySymbol)}
          </p>
        </div>
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
          <p className="text-[11px] text-purple-200/60">Sommes dues aux artistes</p>
          <p className="text-lg font-mono font-extrabold text-[#1DB954] mt-1 tabular-nums">
            {formatMoney(fundTotals.artistOwed, currencySymbol)}
          </p>
        </div>
        <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-4">
          <p className="text-[11px] text-purple-200/60">Réservé ayants droit</p>
          <p className="text-lg font-mono font-extrabold text-[#FFB800] mt-1 tabular-nums">
            {formatMoney(fundTotals.rightsOwed, currencySymbol)}
          </p>
        </div>
      </div>

      {/* Immutable sales ledger */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <BookOpenCheck className="w-4 h-4 text-[#1DB954]" />
          Grand livre des ventes validées (immuable · {salesLedger.length})
        </h3>
        {salesLedger.length === 0 ? (
          <p className="text-xs text-purple-200/55 bg-[#130E24] border border-[#241B40] rounded-2xl p-5">
            Aucune vente validée dans le grand livre pour le moment. Chaque approbation de paiement enregistre automatiquement une ligne immuable avec les taux en vigueur.
          </p>
        ) : (
          <div className="bg-[#130E24] border border-[#241B40] rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[920px]">
              <thead className="bg-[#0D081C] text-purple-200/55 border-b border-[#241B40]">
                <tr>
                  <th className="px-4 py-3">Date / Élément</th>
                  <th className="px-4 py-3">Acheteur & Réf.</th>
                  <th className="px-4 py-3">Brut / Frais</th>
                  <th className="px-4 py-3">Sonora</th>
                  <th className="px-4 py-3">Artiste</th>
                  <th className="px-4 py-3">Ayants droit</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#241B40]">
                {salesLedger.map((s) => (
                  <tr key={s.id} className="text-purple-100">
                    <td className="px-4 py-3">
                      <span className="font-semibold text-white block">{s.itemTitle}</span>
                      <span className="text-[11px] text-purple-200/50">
                        {formatTsDate(s.createdAt)} · {s.purchaseType === 'track_purchase' ? 'Achat titre' : 'Abonnement'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-purple-200/75">
                      <span className="block">{s.buyerEmail}</span>
                      <span className="text-[11px] font-mono text-purple-200/50">
                        {s.operatorName || 'Mobile Money'}{s.paymentReference ? ` · ${s.paymentReference}` : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      <span className="font-bold text-white block">
                        {formatMoney(s.grossAmount, s.currencySymbol)}
                      </span>
                      <span className="text-[11px] text-sky-300">
                        Frais : {formatMoney(s.processingFeeAmount || 0, s.currencySymbol)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#A855F7]">
                      {s.sonoraSharePct}% ({formatMoney(s.sonoraAmount, s.currencySymbol)})
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#1DB954]">
                      {s.artistSharePct}% ({formatMoney(s.artistAmount, s.currencySymbol)})
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#FFB800]">
                      {s.rightsHolderSharePct}% ({formatMoney(s.rightsHolderAmount, s.currencySymbol)})
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          s.settlementStatus === 'refunded'
                            ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                            : s.settlementStatus === 'disputed'
                              ? 'bg-orange-500/15 border-orange-500/30 text-orange-300'
                              : s.settlementStatus === 'pending_clearance'
                                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        }`}
                      >
                        {s.settlementStatus === 'refunded'
                          ? 'Remboursé'
                          : s.settlementStatus === 'disputed'
                            ? 'Litige'
                            : s.settlementStatus === 'pending_clearance'
                              ? 'En attente'
                              : 'Disponible'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
