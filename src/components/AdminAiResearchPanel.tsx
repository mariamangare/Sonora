import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BrandConfig, HeroBannerConfig, WebCitationSource, WebImageResult } from '../types';

interface ResearchMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: WebImageResult[];
  sources?: WebCitationSource[];
}

interface AdminAiResearchPanelProps {
  brand: BrandConfig;
  platformContext: {
    tracksCount: number;
    usersCount: number;
    plansCount: number;
    currencySymbol: string;
    pendingPayments: number;
  };
  onApplyHeroBanner: (banner: HeroBannerConfig) => Promise<void>;
  onSaveBrand: (brand: BrandConfig) => Promise<void>;
}

const QUICK_PROMPTS = [
  'Analyse les tendances Afrobeats et Amapiano pour les 6 prochains mois',
  'Propose un programme complet de bourses pour jeunes artistes indépendants',
  'Comment attirer des sponsors rentables sans nuire à l’écoute gratuite ?',
  'Donne un plan d’action concret pour atteindre 10 000 artistes vérifiés',
];

const PALETTES = [
  { id: 'emerald', label: 'Sonora Émeraude', c1: '#052e16', c2: '#1db954', accent: '#6ee7b7' },
  { id: 'amber', label: 'Or Festival', c1: '#18181b', c2: '#d97706', accent: '#fde68a' },
  { id: 'ocean', label: 'Nuit Indigo', c1: '#09090b', c2: '#0284c7', accent: '#7dd3fc' },
  { id: 'crimson', label: 'Scène Live', c1: '#121212', c2: '#e11d48', accent: '#fda4af' },
];

function renderVisualDataUrl(opts: {
  title: string;
  subtitle: string;
  aspectRatio: '1:1' | '16:9' | '3:4';
  palette: (typeof PALETTES)[number];
}): string {
  const sizes: Record<'1:1' | '16:9' | '3:4', [number, number]> = {
    '1:1': [720, 720],
    '16:9': [960, 540],
    '3:4': [600, 800],
  };
  const [w, h] = sizes[opts.aspectRatio];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Base gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#09090b');
  bg.addColorStop(0.55, opts.palette.c1);
  bg.addColorStop(1, '#09090b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle glowing radial orb
  const orb = ctx.createRadialGradient(w * 0.78, h * 0.25, 10, w * 0.78, h * 0.25, w * 0.55);
  orb.addColorStop(0, `${opts.palette.c2}66`);
  orb.addColorStop(1, 'transparent');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, w, h);

  // Soundwave bars artwork
  const barCount = 34;
  const startX = w * 0.08;
  const usableW = w * 0.84;
  const barW = Math.max(4, usableW / barCount - 6);
  const centerY = h * 0.62;
  for (let i = 0; i < barCount; i++) {
    const wave = Math.abs(Math.sin(i * 0.45 + 0.6)) * 0.7 + 0.2;
    const barH = wave * (h * 0.28);
    ctx.fillStyle = i % 3 === 0 ? opts.palette.accent : opts.palette.c2;
    ctx.globalAlpha = 0.22 + wave * 0.4;
    ctx.beginPath();
    ctx.roundRect(startX + i * (usableW / barCount), centerY - barH / 2, barW, barH, 4);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Typography
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(w * 0.068)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.fillText(opts.title.slice(0, 32), w * 0.08, h * 0.16);

  if (opts.subtitle.trim()) {
    ctx.fillStyle = '#d4d4d8';
    ctx.font = `500 ${Math.round(w * 0.032)}px "DM Sans", sans-serif`;
    ctx.fillText(opts.subtitle.slice(0, 56), w * 0.08, h * 0.27);
  }

  return canvas.toDataURL('image/jpeg', 0.86);
}

export const AdminAiResearchPanel: React.FC<AdminAiResearchPanelProps> = ({
  brand,
  platformContext,
  onApplyHeroBanner,
  onSaveBrand,
}) => {
  const [subTab, setSubTab] = useState<'research' | 'images'>('research');

  // Research Chat state
  const [messages, setMessages] = useState<ResearchMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Free local Studio Visual Generator state
  const [visTitle, setVisTitle] = useState(brand.brandName || 'Sonora');
  const [visSubtitle, setVisSubtitle] = useState('Sélection officielle & nouveaux talents');
  const [paletteId, setPaletteId] = useState(PALETTES[0].id);
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '3:4'>('16:9');
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const sendResearchMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const userMsg: ResearchMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError('');
    setLoading(true);
    window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const resp = await fetch('/api/ai/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          platformContext,
        }),
      });
      const data = (await resp.json()) as {
        reply?: string;
        images?: WebImageResult[];
        sources?: WebCitationSource[];
        error?: string;
      };
      if (!resp.ok) throw new Error(data.error || 'Erreur lors de la recherche IA.');

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: String(data.reply || ''),
          images: Array.isArray(data.images) ? data.images : [],
          sources: Array.isArray(data.sources) ? data.sources : [],
        },
      ]);
      window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de la requête IA.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleGenerateVisual = (e: React.FormEvent) => {
    e.preventDefault();
    const palette = PALETTES.find((p) => p.id === paletteId) || PALETTES[0];
    const url = renderVisualDataUrl({
      title: visTitle.trim() || 'Sonora',
      subtitle: visSubtitle.trim(),
      aspectRatio,
      palette,
    });
    if (url) setGeneratedUrl(url);
  };

  const handleDownloadImage = () => {
    if (!generatedUrl) return;
    const link = document.createElement('a');
    link.href = generatedUrl;
    link.download = `sonora-visuel-${Date.now()}.jpg`;
    link.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#1db954]" />
            Assistant Recherche IA & Studio Visuel
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Posez vos questions stratégiques en continu ou composez vos bannières, pochettes et logos gratuitement.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-zinc-900 border border-zinc-800 rounded-full">
          <button
            type="button"
            onClick={() => setSubTab('research')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'research' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Recherche IA
          </button>
          <button
            type="button"
            onClick={() => setSubTab('images')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'images' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Créer un visuel
          </button>
        </div>
      </div>

      {/* Mode 1: ChatGPT / Claude / Gemini-style Research Assistant */}
      {subTab === 'research' && (
        <div className="rounded-2xl bg-[#0e0e10] border border-zinc-800 flex flex-col h-[560px] overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800/80 flex items-center justify-between bg-[#121212] shrink-0">
            <span className="text-xs font-semibold text-zinc-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#1db954]" />
              Session de recherche privée · Administrateur Sonora
            </span>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Effacer
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto sonora-scroll p-4 md:p-6 space-y-5">
            {messages.length === 0 ? (
              <div className="max-w-2xl mx-auto py-8 text-center space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-[#1db954]/15 border border-[#1db954]/30 flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6 text-[#1db954]" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Comment puis-je vous aider aujourd’hui ?</h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Renseignez-vous sur la musique, le marketing, les bourses artistes, les contrats sponsors ou la croissance de Sonora.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendResearchMessage(q)}
                      className="p-3.5 rounded-xl bg-[#18181b] hover:bg-[#27272a] border border-zinc-800 text-xs text-zinc-200 leading-relaxed transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] md:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#27272a] text-white'
                        : 'bg-[#141416] border border-zinc-800/80 text-zinc-100'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    {m.role === 'assistant' && Array.isArray(m.images) && m.images.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-zinc-800 space-y-2">
                        <p className="text-[11px] font-bold text-[#1db954] flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5" />
                          Images trouvées sur Internet ({m.images.length})
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {m.images.map((img) => (
                            <div
                              key={img.id}
                              className="rounded-lg overflow-hidden border border-zinc-800 bg-black"
                            >
                              <a href={img.sourceUrl} target="_blank" rel="noreferrer" className="block aspect-[4/3] overflow-hidden">
                                <img
                                  src={img.thumbUrl || img.imageUrl}
                                  alt={img.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover hover:scale-105 transition-transform"
                                />
                              </a>
                              <div className="p-2 flex items-center justify-between gap-1 text-[10px]">
                                <span className="truncate text-zinc-200">{img.title}</span>
                                <a
                                  href={img.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[#1db954] shrink-0"
                                  title="Ouvrir la source"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {m.role === 'assistant' && Array.isArray(m.sources) && m.sources.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-zinc-800/60 flex flex-wrap gap-1.5">
                        {m.sources.map((s, idx) => (
                          <a
                            key={`${s.url}_${idx}`}
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white"
                          >
                            <ExternalLink className="w-2.5 h-2.5" />
                            <span className="max-w-[140px] truncate">{s.title || s.url}</span>
                          </a>
                        ))}
                      </div>
                    )}
                    {m.role === 'assistant' && (
                      <div className="mt-2 pt-2 border-t border-zinc-800/60 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleCopy(m.id, m.content)}
                          className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                        >
                          {copiedId === m.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#1db954]" /> Copié
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copier
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-[#141416] border border-zinc-800/80 text-xs text-zinc-400 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1db954]" />
                  Recherche et analyse en cours...
                </div>
              </div>
            )}
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendResearchMessage();
            }}
            className="p-3 bg-[#121212] border-t border-zinc-800/80 flex items-center gap-2 shrink-0"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Poser une question à l’assistant IA..."
              className="flex-1 px-4 py-3 rounded-full bg-zinc-950 border border-zinc-800 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#1db954]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="w-11 h-11 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black flex items-center justify-center cursor-pointer disabled:opacity-40 shrink-0"
              aria-label="Envoyer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mode 2: Free Local Visual Generator (no paid key required) */}
      {subTab === 'images' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6">
          <form
            onSubmit={handleGenerateVisual}
            className="bg-[#121212] border border-zinc-800 rounded-2xl p-5 space-y-4 h-fit"
          >
            <p className="text-xs text-zinc-400 leading-relaxed">
              Générateur visuel local gratuit intégré : créez des bannières, pochettes ou logos aux couleurs de Sonora sans clé API payante.
            </p>
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Titre du visuel</label>
              <input
                required
                value={visTitle}
                onChange={(e) => setVisTitle(e.target.value)}
                maxLength={32}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#1db954]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Sous-titre</label>
              <input
                value={visSubtitle}
                onChange={(e) => setVisSubtitle(e.target.value)}
                maxLength={56}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-[#1db954]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5">Ambiance couleur</label>
              <div className="grid grid-cols-2 gap-2">
                {PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaletteId(p.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                      paletteId === p.id
                        ? 'bg-zinc-800 text-white border-[#1db954]'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: p.c2 }} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5">Format</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: '16:9', label: '16:9 Bannière' },
                    { id: '1:1', label: '1:1 Pochette' },
                    { id: '3:4', label: '3:4 Affiche' },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setAspectRatio(fmt.id)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                      aspectRatio === fmt.id
                        ? 'bg-white text-black border-white'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="btn-spotify w-full py-3 px-4 text-sm">
              <ImageIcon className="w-4 h-4" /> Créer le visuel
            </button>
          </form>

          <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-5 flex flex-col items-center justify-center min-h-[340px] gap-4">
            {generatedUrl ? (
              <>
                <img
                  src={generatedUrl}
                  alt="Visuel créé"
                  className="w-full max-h-[340px] object-contain rounded-xl border border-zinc-800 bg-black"
                />
                <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={handleDownloadImage}
                    className="btn-studio px-4 py-2 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" /> Télécharger
                  </button>
                  <button
                    type="button"
                    disabled={applying}
                    onClick={async () => {
                      setApplying(true);
                      try {
                        await onApplyHeroBanner({
                          bannerDataUrl: generatedUrl,
                          kicker: 'Sonora Exclusif',
                          headline: visTitle.trim() || brand.brandName || 'Sonora',
                          subtitle: visSubtitle.trim(),
                          ctaLabel: 'Explorer les nouveautés',
                        });
                      } finally {
                        setApplying(false);
                      }
                    }}
                    className="btn-spotify px-4 py-2 text-xs"
                  >
                    Appliquer en bannière
                  </button>
                  <button
                    type="button"
                    disabled={applying}
                    onClick={async () => {
                      setApplying(true);
                      try {
                        await onSaveBrand({
                          ...brand,
                          logoDataUrl: generatedUrl,
                        });
                      } finally {
                        setApplying(false);
                      }
                    }}
                    className="btn-studio px-4 py-2 text-xs"
                  >
                    Appliquer en logo
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center text-zinc-500 space-y-2">
                <ImageIcon className="w-10 h-10 mx-auto opacity-40" />
                <p className="text-xs">
                  Cliquez sur « Créer le visuel » pour générer une bannière ou pochette instantanément.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
