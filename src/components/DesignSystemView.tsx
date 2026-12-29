import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Palette,
  Play,
  Sliders,
  Sparkles,
  Type,
} from 'lucide-react';

interface DesignSystemViewProps {
  onBack: () => void;
}

const COLOR_TOKENS = [
  { name: 'Fond Nuit Cosmique', token: '--color-bg-deep', hex: '#090612' },
  { name: 'Surface Carte', token: '--color-card', hex: '#130E24' },
  { name: 'Bordure Élevée', token: '--color-border', hex: '#241B40' },
  { name: 'Violet Néon Sonora', token: '--color-primary', hex: '#8B2DF5' },
  { name: 'Lilas Accent', token: '--color-accent', hex: '#A855F7' },
  { name: 'Rose Couchant CTA', token: '--color-sunset', hex: '#FF4D8D' },
  { name: 'Émeraude Lecture', token: '--color-play', hex: '#1DB954' },
  { name: 'Or Certification / VIP', token: '--color-gold', hex: '#FFB800' },
];

const SPACING_TOKENS = [
  { label: 'Compact (gap-2)', px: '8px', cls: 'w-2' },
  { label: 'Standard (gap-3)', px: '12px', cls: 'w-3' },
  { label: 'Carte (p-4)', px: '16px', cls: 'w-4' },
  { label: 'Section (space-y-6)', px: '24px', cls: 'w-6' },
  { label: 'Écran (p-8)', px: '32px', cls: 'w-8' },
];

export const DesignSystemView: React.FC<DesignSystemViewProps> = ({ onBack }) => {
  const [sampleToggle, setSampleToggle] = useState(true);
  const [sampleInput, setSampleInput] = useState('Soleil d’Abidjan');
  const [samplePill, setSamplePill] = useState<'tout' | 'albums' | 'achats'>('tout');

  return (
    <div className="space-y-8 pb-14 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs text-purple-200/70 hover:text-white mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour aux paramètres
          </button>
          <h1 className="text-3xl font-display font-extrabold text-white flex items-center gap-2.5">
            <Palette className="w-7 h-7 text-[#A855F7]" />
            Design System Sonora
          </h1>
          <p className="text-sm text-purple-200/65 mt-1">
            Documentation officielle des couleurs, typographies, boutons, cartes, formulaires, tableaux, espacements et animations.
          </p>
        </div>
      </div>

      {/* 1. Couleurs */}
      <section className="rounded-3xl bg-[#130E24] border border-[#241B40] p-6 space-y-4">
        <h2 className="text-lg font-display font-bold text-white">1. Palette de couleurs</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {COLOR_TOKENS.map((c) => (
            <div key={c.token} className="rounded-2xl overflow-hidden border border-[#241B40] bg-[#0D081C]">
              <div className="h-16" style={{ backgroundColor: c.hex }} />
              <div className="p-3 space-y-0.5">
                <p className="text-xs font-bold text-white">{c.name}</p>
                <p className="text-[11px] font-mono text-purple-200/60">{c.hex}</p>
                <p className="text-[10px] font-mono text-[#A855F7] truncate">{c.token}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Typographie */}
      <section className="rounded-3xl bg-[#130E24] border border-[#241B40] p-6 space-y-4">
        <h2 className="text-lg font-display font-bold text-white flex items-center gap-2">
          <Type className="w-5 h-5 text-[#A855F7]" />
          2. Hiérarchie typographique
        </h2>
        <div className="space-y-3 divide-y divide-[#241B40]/70">
          <div className="pt-1">
            <p className="text-[11px] font-mono text-purple-200/55">Display XL · font-display font-extrabold</p>
            <p className="text-3xl font-display font-extrabold text-white">Stream. Découvre. Profite.</p>
          </div>
          <div className="pt-3">
            <p className="text-[11px] font-mono text-purple-200/55">Section Heading · text-xl font-bold</p>
            <p className="text-xl font-display font-bold text-white">Bibliothèque musicale personnelle</p>
          </div>
          <div className="pt-3">
            <p className="text-[11px] font-mono text-purple-200/55">Body · text-sm text-purple-100/80</p>
            <p className="text-sm text-purple-100/80">
              Écoutez gratuitement vos artistes préférés en ligne, créez vos playlists et gérez vos téléchargements hors connexion.
            </p>
          </div>
          <div className="pt-3">
            <p className="text-[11px] font-mono text-purple-200/55">Tabular / Timer · font-mono tabular-nums</p>
            <p className="text-sm font-mono tabular-nums text-[#1DB954]">03:42 · 245 000 écoutes · 2 500 FCFA</p>
          </div>
        </div>
      </section>

      {/* 3. Boutons & Menus */}
      <section className="rounded-3xl bg-[#130E24] border border-[#241B40] p-6 space-y-5">
        <h2 className="text-lg font-display font-bold text-white">3. Boutons, menus & filtres</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-violet px-5 py-2.5 text-sm cursor-pointer">
            <Sparkles className="w-4 h-4" />
            Action Violette
          </button>
          <button className="btn-sunset px-5 py-2.5 text-sm cursor-pointer">
            CTA Principal
          </button>
          <button className="btn-spotify px-5 py-2.5 text-sm cursor-pointer">
            <Play className="w-4 h-4 fill-black" />
            Lecture
          </button>
          <button className="px-5 py-2.5 rounded-full bg-[#1C1433] hover:bg-[#2A1F4B] border border-[#2C2050] text-sm font-semibold text-white cursor-pointer">
            Secondaire
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#241B40]">
          {(['tout', 'albums', 'achats'] as const).map((pill) => (
            <button
              key={pill}
              onClick={() => setSamplePill(pill)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer transition-colors ${
                samplePill === pill
                  ? 'bg-[#8B2DF5] text-white shadow-[0_0_14px_rgba(139,45,245,0.45)]'
                  : 'bg-[#17112B] text-purple-200/70 hover:bg-[#241B40]'
              }`}
            >
              {pill}
            </button>
          ))}
        </div>
      </section>

      {/* 4. Formulaires & Cartes */}
      <section className="rounded-3xl bg-[#130E24] border border-[#241B40] p-6 space-y-4">
        <h2 className="text-lg font-display font-bold text-white flex items-center gap-2">
          <Sliders className="w-5 h-5 text-[#A855F7]" />
          4. Formulaires & composants interactifs
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-purple-200/80 block">Champ texte standard</label>
            <input
              type="text"
              value={sampleInput}
              onChange={(e) => setSampleInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white focus:outline-none focus:border-[#8B2DF5]"
            />
          </div>
          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#0D081C] border border-[#241B40]">
            <div>
              <p className="text-sm font-bold text-white">Interrupteur Sonora</p>
              <p className="text-xs text-purple-200/60">Actif : {sampleToggle ? 'Oui' : 'Non'}</p>
            </div>
            <button
              onClick={() => setSampleToggle((v) => !v)}
              aria-label="Basculer l'exemple"
              className={`w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                sampleToggle ? 'bg-[#8B2DF5]' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  sampleToggle ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* 5. Tableau */}
      <section className="rounded-3xl bg-[#130E24] border border-[#241B40] overflow-hidden">
        <div className="p-5 border-b border-[#241B40]">
          <h2 className="text-lg font-display font-bold text-white">5. Tableau de données</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D081C] text-purple-200/60 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Composant</th>
                <th className="px-5 py-3">Rayon</th>
                <th className="px-5 py-3">Usage principal</th>
                <th className="px-5 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#241B40]/70 text-purple-100/85">
              <tr>
                <td className="px-5 py-3 font-semibold text-white">Carte standard</td>
                <td className="px-5 py-3 font-mono">rounded-2xl</td>
                <td className="px-5 py-3">Titres, albums, playlists</td>
                <td className="px-5 py-3 text-[#1DB954] font-semibold inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Actif
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-semibold text-white">Panneau / Modale</td>
                <td className="px-5 py-3 font-mono">rounded-3xl</td>
                <td className="px-5 py-3">Formulaires, profils, paramètres</td>
                <td className="px-5 py-3 text-[#1DB954] font-semibold inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Actif
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-semibold text-white">Bouton CTA</td>
                <td className="px-5 py-3 font-mono">rounded-full</td>
                <td className="px-5 py-3">Lecture, achat, abonnement</td>
                <td className="px-5 py-3 text-[#1DB954] font-semibold inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Actif
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. Espacements & Animations */}
      <section className="rounded-3xl bg-[#130E24] border border-[#241B40] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="text-lg font-display font-bold text-white">6. Grille d’espacements</h2>
          {SPACING_TOKENS.map((s) => (
            <div key={s.label} className="flex items-center gap-3 text-xs">
              <div className={`h-4 rounded bg-[#8B2DF5] shrink-0 ${s.cls}`} />
              <span className="text-white font-semibold">{s.label}</span>
              <span className="font-mono text-purple-200/55 ml-auto">{s.px}</span>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <h2 className="text-lg font-display font-bold text-white">7. Animation Égaliseur</h2>
          <p className="text-xs text-purple-200/65">
            Utilisée dans le lecteur plein écran pour signaler la lecture audio active sans surcharge visuelle.
          </p>
          <div className="h-14 flex items-end gap-1.5 px-3 py-2 rounded-2xl bg-[#0D081C] border border-[#241B40]">
            {[35, 70, 50, 95, 60, 82, 42, 88, 55, 76, 40, 68].map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-t-sm bg-gradient-to-t from-[#6D28D9] via-[#A855F7] to-[#FF007A] sonora-eq-bar"
                style={{
                  height: `${h}%`,
                  animationDelay: `${(i % 6) * 0.12}s`,
                  animationDuration: `${0.7 + (i % 4) * 0.15}s`,
                }}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
