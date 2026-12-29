import React, { useState } from 'react';
import { LogIn, Mail, ShieldCheck, UserPlus, X } from 'lucide-react';
import { BrandConfig } from '../types';
import { BrandLogo } from './BrandLogo';

interface AuthModalProps {
  isOpen: boolean;
  brand: BrandConfig;
  onClose: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onRegisterEmail: (displayName: string, email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  reason?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  brand,
  onClose,
  onSignInGoogle,
  onSignInEmail,
  onRegisterEmail,
  onResetPassword,
  reason,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (!isOpen) return null;

  const translateAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('email-already-in-use')) return 'Cet e-mail possède déjà un compte.';
    if (raw.includes('invalid-credential') || raw.includes('wrong-password'))
      return 'E-mail ou mot de passe incorrect.';
    if (raw.includes('weak-password')) return 'Mot de passe trop court (6 caractères minimum).';
    if (raw.includes('invalid-email')) return 'Adresse e-mail invalide.';
    if (raw.includes('popup-closed-by-user')) return 'Fenêtre Google fermée.';
    return raw;
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    setInfo('');
    try {
      await onSignInGoogle();
      onClose();
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'login') {
        await onSignInEmail(email, password);
        onClose();
      } else if (mode === 'register') {
        if (!displayName.trim()) {
          setError('Indiquez votre nom complet ou nom d’artiste.');
          setLoading(false);
          return;
        }
        await onRegisterEmail(displayName, email, password);
        setInfo(
          'Compte créé ! Un e-mail de vérification a été envoyé à votre boîte mail. Pensez à le valider.'
        );
        setPassword('');
        setMode('login');
      } else {
        await onResetPassword(email);
        setInfo('Un lien de réinitialisation a été envoyé à votre adresse e-mail.');
      }
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-[#121212] border border-zinc-800 rounded-2xl p-6 relative my-6">
        <button
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1.5 rounded-full hover:bg-zinc-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-4">
          <BrandLogo brand={brand} size="md" showName showTagline />
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed mb-4">
          {reason ||
            'Créez votre compte personnel indépendant (e-mail + mot de passe) ou connectez-vous avec Google pour profiter de toutes les fonctionnalités Sonora.'}
        </p>

        {/* Mode switch */}
        <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-xl mb-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setInfo('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
              mode === 'login' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Se connecter
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setInfo('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
              mode === 'register' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Créer un compte
          </button>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3 mb-4">
          {mode === 'register' && (
            <input
              required
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nom complet ou nom d’artiste"
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#1db954]"
            />
          )}
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Votre adresse e-mail"
            className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#1db954]"
          />
          {mode !== 'reset' && (
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe (min. 6 caractères)"
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#1db954]"
            />
          )}

          {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}
          {info && <p className="text-xs text-[#1db954] font-medium">{info}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {mode === 'register' ? (
              <UserPlus className="w-4 h-4" />
            ) : (
              <Mail className="w-4 h-4" />
            )}
            {loading
              ? 'Patientez...'
              : mode === 'register'
                ? 'Créer mon compte personnel'
                : mode === 'reset'
                  ? 'Envoyer le lien de récupération'
                  : 'Connexion par e-mail'}
          </button>
        </form>

        {mode === 'login' && (
          <button
            type="button"
            onClick={() => {
              setMode('reset');
              setError('');
              setInfo('');
            }}
            className="text-xs text-zinc-400 hover:text-white mb-4 block mx-auto cursor-pointer"
          >
            Mot de passe oublié ?
          </button>
        )}

        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-zinc-800" />
          <span className="text-[11px] text-zinc-500">OU</span>
          <div className="flex-1 h-px bg-zinc-800" />
        </div>

        <button
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-full bg-white hover:bg-zinc-100 text-black font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Continuer avec Google
        </button>

        <div className="flex items-center gap-2 text-[11px] text-zinc-500 mt-4">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1db954] shrink-0" />
          <span>Comptes indépendants · Vérification e-mail & sécurité Firebase</span>
        </div>
      </div>
    </div>
  );
};
