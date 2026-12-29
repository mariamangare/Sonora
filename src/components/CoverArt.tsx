import React, { useState } from 'react';
import { Disc3, Mic2, Radio } from 'lucide-react';

const THEME_GRADIENTS: Record<string, string> = {
  emerald: 'from-emerald-800 via-emerald-950 to-zinc-950',
  amber: 'from-amber-800 via-stone-900 to-zinc-950',
  teal: 'from-teal-800 via-slate-900 to-zinc-950',
  slate: 'from-slate-700 via-zinc-900 to-zinc-950',
  forest: 'from-green-900 via-zinc-900 to-black',
  bronze: 'from-orange-900 via-zinc-900 to-black',
  indigo: 'from-indigo-900 via-slate-950 to-black',
  obsidian: 'from-zinc-700 via-zinc-900 to-black',
};

interface CoverArtProps {
  src?: string;
  alt: string;
  theme?: string;
  title?: string;
  isPodcast?: boolean;
  className?: string;
  rounded?: string;
}

export const CoverArt: React.FC<CoverArtProps> = ({
  src,
  alt,
  theme = 'emerald',
  title,
  isPodcast = false,
  className = 'w-12 h-12',
  rounded = 'rounded-md',
}) => {
  const [failed, setFailed] = useState(false);
  const gradient = THEME_GRADIENTS[theme] || THEME_GRADIENTS.emerald;

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} ${rounded} object-cover bg-zinc-900 shrink-0`}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={`${className} ${rounded} bg-gradient-to-br ${gradient} border border-white/10 flex flex-col items-center justify-center shrink-0 overflow-hidden select-none p-2 text-center`}
    >
      {isPodcast ? (
        <Mic2 className="w-5 h-5 text-zinc-200/80 mb-1" />
      ) : theme === 'slate' ? (
        <Radio className="w-5 h-5 text-zinc-200/80 mb-1" />
      ) : (
        <Disc3 className="w-5 h-5 text-emerald-300/85 mb-1" />
      )}
      {title && (
        <span className="text-[10px] font-semibold tracking-tight text-white/85 line-clamp-2 leading-tight">
          {title}
        </span>
      )}
    </div>
  );
};
