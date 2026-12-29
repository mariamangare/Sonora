import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';

interface ReportContentModalProps {
  target: {
    targetType: 'track' | 'account';
    targetId: string;
    targetTitle: string;
    targetOwnerUid?: string;
  } | null;
  onClose: () => void;
  onSubmit: (payload: {
    targetType: 'track' | 'account';
    targetId: string;
    targetTitle: string;
    targetOwnerUid?: string;
    reason: string;
    details: string;
  }) => Promise<void>;
}

const REPORT_REASONS = [
  'Violation des droits d’auteur',
  'Contenu inapproprié ou offensant',
  'Usurpation d’identité / Faux compte',
  'Spam ou fraude de paiement',
  'Problème audio ou fichier corrompu',
  'Autre motif',
];

export const ReportContentModal: React.FC<ReportContentModalProps> = ({
  target,
  onClose,
  onSubmit,
}) => {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        ...target,
        reason,
        details: details.trim(),
      });
      setDetails('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#130E24] border border-[#2C2050] p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Flag className="w-4 h-4 text-rose-400" />
              Signaler {target.targetType === 'track' ? 'un titre' : 'un compte'}
            </h3>
            <p className="text-xs text-purple-200/60 mt-1 truncate max-w-[300px]">
              {target.targetTitle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-purple-200/75 mb-1.5">
              Motif du signalement
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl bg-[#0D0819] border border-[#2C2050] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B2DF5]"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-purple-200/75 mb-1.5">
              Précisions complémentaires (optionnel)
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Décrivez brièvement le problème constaté..."
              className="w-full rounded-xl bg-[#0D0819] border border-[#2C2050] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B2DF5]"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-studio px-4 py-2 text-xs"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-full bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Envoi...' : 'Envoyer le signalement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
