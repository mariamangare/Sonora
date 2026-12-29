import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        title="Installer Sonora sur votre appareil"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-zinc-700 hover:border-[#1db954] text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-[#1db954]" />
        <span className="hidden sm:inline">Installer</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-4 relative">
            <button
              onClick={() => setShowGuide(false)}
              aria-label="Fermer"
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-6 h-6 text-[#1db954]" />
              <h3 className="text-lg font-bold text-white">Installer Sonora</h3>
            </div>
            {isIOS ? (
              <p className="text-sm text-zinc-300 leading-relaxed">
                Sur iPhone / iPad (Safari) : touchez le bouton <strong>Partager</strong> en bas de l’écran, puis choisissez <strong>Sur l’écran d’accueil</strong> pour utiliser Sonora comme une application native.
              </p>
            ) : (
              <div className="space-y-2 text-sm text-zinc-300 leading-relaxed">
                <p>
                  Sonora est une application installable (PWA) sur Android, Windows, macOS et iOS :
                </p>
                <ul className="list-disc list-inside text-xs text-zinc-400 space-y-1.5">
                  <li>Sur <strong>Android / Chrome</strong> : menu ⋮ puis <strong>Installer l’application</strong>.</li>
                  <li>Sur <strong>PC / Mac (Chrome ou Edge)</strong> : cliquez sur l’icône d’installation dans la barre d’adresse.</li>
                  <li>Sur <strong>iPhone / iPad</strong> : bouton Partager → <strong>Sur l’écran d’accueil</strong>.</li>
                </ul>
              </div>
            )}
            <button
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-full bg-[#1db954] text-black font-bold text-sm cursor-pointer"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-24 left-4 z-50 flex items-center gap-2 rounded-full bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-black shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Mode hors connexion — Données en cache actives</span>
    </div>
  );
};
