import React from 'react';
import { BrandConfig } from '../types';

interface BrandLogoProps {
  brand: BrandConfig;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  showTagline?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  brand,
  size = 'md',
  showName = true,
  showTagline = false,
}) => {
  const svgDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-14 h-14' : 'w-9 h-9';
  const imgDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';
  const gradId = `sonoraLogoGrad_${size}`;

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0">
      {brand.logoDataUrl ? (
        <img
          src={brand.logoDataUrl}
          alt={brand.brandName || 'Sonora'}
          className={`${imgDim} object-cover ${
            brand.logoShape === 'circle' ? 'rounded-full' : 'rounded-xl'
          } border border-[#322658] shrink-0`}
        />
      ) : (
        <svg
          viewBox="0 0 48 48"
          className={`${svgDim} shrink-0 drop-shadow-[0_0_12px_rgba(255,0,122,0.45)]`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8B2DF5" />
              <stop offset="52%" stopColor="#FF007A" />
              <stop offset="100%" stopColor="#FF8A00" />
            </linearGradient>
          </defs>
          {/* Left soundbars */}
          <rect x="4" y="18" width="4" height="12" rx="2" fill={`url(#${gradId})`} />
          <rect x="10.5" y="12" width="4" height="24" rx="2" fill={`url(#${gradId})`} />
          {/* Play triangle */}
          <path
            d="M19 10.5c0-2.6 2.8-4.2 5-2.9l16.2 10.1c2.1 1.3 2.1 4.4 0 5.7L24 33.5c-2.2 1.3-5-.3-5-2.9V10.5z"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d="M24 16.5l10 6.5-10 6.5V16.5z"
            fill={`url(#${gradId})`}
          />
        </svg>
      )}
      {showName && (
        <span className="flex flex-col leading-tight">
          <span
            className={`font-display font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 ${
              size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl'
            }`}
          >
            {brand.brandName || 'Sonora'}
          </span>
          {showTagline && (
            <span className="text-[11px] text-purple-200/75 font-medium truncate max-w-[200px]">
              {brand.tagline || 'Stream. Découvre. Profite.'}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
