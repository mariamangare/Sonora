import { SonoraAssetCategory, SonoraAssetStatus, SonoraEditorKind } from '../types';

export const SONORA_ASSET_CATEGORIES: { id: SonoraAssetCategory; label: string }[] = [
  { id: 'logo', label: 'Logos' },
  { id: 'icon', label: 'Icônes' },
  { id: 'photo', label: 'Photographies' },
  { id: 'avatar', label: 'Avatars' },
  { id: 'cover_art', label: 'Pochettes musicales' },
  { id: 'poster', label: 'Affiches' },
  { id: 'banner', label: 'Bannières' },
  { id: 'ad_creative', label: 'Créations publicitaires' },
  { id: 'promo_video', label: 'Vidéos promotionnelles' },
  { id: 'sponsor_asset', label: 'Ressources sponsors' },
  { id: 'event_asset', label: 'Ressources événements' },
];

export const SONORA_ASSET_STATUS_META: Record<
  SonoraAssetStatus,
  { label: string; badgeClass: string }
> = {
  draft: { label: 'Brouillon', badgeClass: 'bg-zinc-800 text-zinc-300 border-zinc-700' },
  pending_approval: {
    label: 'En attente du fondateur',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  approved: {
    label: 'Validée',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  published: {
    label: 'Publiée',
    badgeClass: 'bg-[#1DB954]/20 text-[#1ed760] border-[#1DB954]/50',
  },
  archived: {
    label: 'Archivée',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  },
};

export interface StudioLayer {
  id: string;
  name: string;
  kind: 'text' | 'rect' | 'circle' | 'star' | 'image';
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  color: string;
  strokeColor?: string;
  radius?: number;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: 'normal' | 'bold' | '900';
  imageSrc?: string;
  assetId?: string;
  visible: boolean;
  locked: boolean;
}

export interface StudioScene {
  bgColor: string;
  bgGradientTo?: string;
  layers: StudioLayer[];
}

export interface SpecializedEditorMeta {
  kind: SonoraEditorKind;
  label: string;
  category: SonoraAssetCategory;
  width: number;
  height: number;
  description: string;
  defaultScene: StudioScene;
}

export const STUDIO_FONTS = [
  'system-ui, -apple-system, sans-serif',
  'Georgia, serif',
  'Impact, sans-serif',
  'Trebuchet MS, sans-serif',
  'Courier New, monospace',
];

export const SPECIALIZED_EDITORS: SpecializedEditorMeta[] = [
  {
    kind: 'LogoEditor',
    label: 'LogoEditor',
    category: 'logo',
    width: 640,
    height: 260,
    description: 'Identité principale & déclinaisons de marque Sonora',
    defaultScene: {
      bgColor: '#0B0816',
      bgGradientTo: '#1E1140',
      layers: [
        {
          id: 'l_logo_ring',
          name: 'Orbite',
          kind: 'circle',
          x: 68,
          y: 70,
          w: 120,
          h: 120,
          rotation: 0,
          opacity: 1,
          color: '#1DB954',
          visible: true,
          locked: false,
        },
        {
          id: 'l_logo_spark',
          name: 'Étincelle',
          kind: 'star',
          x: 98,
          y: 100,
          w: 60,
          h: 60,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          visible: true,
          locked: false,
        },
        {
          id: 'l_logo_txt',
          name: 'Marque',
          kind: 'text',
          x: 215,
          y: 88,
          w: 360,
          h: 72,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          text: 'SONORA',
          fontSize: 64,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
        {
          id: 'l_logo_sub',
          name: 'Signature',
          kind: 'text',
          x: 218,
          y: 162,
          w: 340,
          h: 28,
          rotation: 0,
          opacity: 0.85,
          color: '#C4B5FD',
          text: 'MUSIQUE · DÉCOUVERTE · CONNEXION',
          fontSize: 16,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 'bold',
          visible: true,
          locked: false,
        },
      ],
    },
  },
  {
    kind: 'BannerEditor',
    label: 'BannerEditor',
    category: 'banner',
    width: 1200,
    height: 400,
    description: 'Bannière héroïque d’accueil et campagnes promotionnelles',
    defaultScene: {
      bgColor: '#130A2B',
      bgGradientTo: '#0E4E33',
      layers: [
        {
          id: 'l_ban_pill',
          name: 'Badge',
          kind: 'rect',
          x: 70,
          y: 78,
          w: 220,
          h: 36,
          rotation: 0,
          opacity: 1,
          color: '#1DB954',
          radius: 18,
          visible: true,
          locked: false,
        },
        {
          id: 'l_ban_btxt',
          name: 'Label badge',
          kind: 'text',
          x: 92,
          y: 86,
          w: 180,
          h: 24,
          rotation: 0,
          opacity: 1,
          color: '#050505',
          text: 'NOUVELLE SAISON',
          fontSize: 16,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
        {
          id: 'l_ban_h1',
          name: 'Titre',
          kind: 'text',
          x: 70,
          y: 138,
          w: 760,
          h: 84,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          text: 'VIBREZ AU RYTHME SONORA',
          fontSize: 54,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
        {
          id: 'l_ban_sub',
          name: 'Sous-titre',
          kind: 'text',
          x: 72,
          y: 230,
          w: 620,
          h: 40,
          rotation: 0,
          opacity: 0.9,
          color: '#E9D5FF',
          text: 'Découvrez les talents africains et internationaux en direct.',
          fontSize: 24,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 'normal',
          visible: true,
          locked: false,
        },
      ],
    },
  },
  {
    kind: 'CoverArtEditor',
    label: 'CoverArtEditor',
    category: 'cover_art',
    width: 720,
    height: 720,
    description: 'Pochette carrée single, EP ou album prête pour le streaming',
    defaultScene: {
      bgColor: '#1E1140',
      bgGradientTo: '#8B2DF5',
      layers: [
        {
          id: 'l_cov_c',
          name: 'Halo',
          kind: 'circle',
          x: 180,
          y: 140,
          w: 360,
          h: 360,
          rotation: 0,
          opacity: 0.85,
          color: '#FF007A',
          visible: true,
          locked: false,
        },
        {
          id: 'l_cov_t',
          name: 'Titre single',
          kind: 'text',
          x: 64,
          y: 520,
          w: 590,
          h: 72,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          text: 'TITRE DU SINGLE',
          fontSize: 54,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
        {
          id: 'l_cov_a',
          name: 'Artiste',
          kind: 'text',
          x: 68,
          y: 598,
          w: 480,
          h: 36,
          rotation: 0,
          opacity: 0.9,
          color: '#1DB954',
          text: 'NOM DE L’ARTISTE',
          fontSize: 26,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 'bold',
          visible: true,
          locked: false,
        },
      ],
    },
  },
  {
    kind: 'ArtistVisualEditor',
    label: 'ArtistVisualEditor',
    category: 'avatar',
    width: 720,
    height: 720,
    description: 'Visuel promotionnel et avatar de profil artiste certifié',
    defaultScene: {
      bgColor: '#0D261B',
      bgGradientTo: '#0B0816',
      layers: [
        {
          id: 'l_art_bg',
          name: 'Cadre',
          kind: 'rect',
          x: 48,
          y: 48,
          w: 624,
          h: 624,
          rotation: 0,
          opacity: 0.25,
          color: '#1DB954',
          radius: 40,
          visible: true,
          locked: false,
        },
        {
          id: 'l_art_n',
          name: 'Nom',
          kind: 'text',
          x: 84,
          y: 560,
          w: 550,
          h: 60,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          text: 'ARTISTE OFFICIEL',
          fontSize: 44,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
      ],
    },
  },
  {
    kind: 'ContestPosterEditor',
    label: 'ContestPosterEditor',
    category: 'poster',
    width: 640,
    height: 860,
    description: 'Affiche de concours, défi créateur & classement Grammy Awards',
    defaultScene: {
      bgColor: '#120C24',
      bgGradientTo: '#4C1D95',
      layers: [
        {
          id: 'l_con_star',
          name: 'Trophée étoile',
          kind: 'star',
          x: 230,
          y: 96,
          w: 180,
          h: 180,
          rotation: 0,
          opacity: 1,
          color: '#FFB800',
          visible: true,
          locked: false,
        },
        {
          id: 'l_con_t',
          name: 'Titre concours',
          kind: 'text',
          x: 56,
          y: 340,
          w: 528,
          h: 84,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          text: 'SONORA AWARDS',
          fontSize: 52,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
        {
          id: 'l_con_sub',
          name: 'Dates',
          kind: 'text',
          x: 58,
          y: 442,
          w: 520,
          h: 48,
          rotation: 0,
          opacity: 0.95,
          color: '#FFB800',
          text: 'VOTES OUVERTS · ÉDITION OFFICIELLE',
          fontSize: 22,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 'bold',
          visible: true,
          locked: false,
        },
      ],
    },
  },
  {
    kind: 'EventPosterEditor',
    label: 'EventPosterEditor',
    category: 'event_asset',
    width: 640,
    height: 860,
    description: 'Affiche officielle festival, concert ou rencontre créateurs',
    defaultScene: {
      bgColor: '#0A0714',
      bgGradientTo: '#9D174D',
      layers: [
        {
          id: 'l_ev_t',
          name: 'Événement',
          kind: 'text',
          x: 52,
          y: 260,
          w: 540,
          h: 96,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          text: 'FESTIVAL LIVE',
          fontSize: 60,
          fontFamily: 'Impact, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
        {
          id: 'l_ev_loc',
          name: 'Lieu',
          kind: 'text',
          x: 56,
          y: 380,
          w: 520,
          h: 44,
          rotation: 0,
          opacity: 0.9,
          color: '#1DB954',
          text: 'ABIDJAN · DAKAR · BAMAKO',
          fontSize: 24,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 'bold',
          visible: true,
          locked: false,
        },
      ],
    },
  },
  {
    kind: 'SponsorVisualEditor',
    label: 'SponsorVisualEditor',
    category: 'sponsor_asset',
    width: 960,
    height: 500,
    description: 'Création publicitaire et visuel partenaire / sponsor',
    defaultScene: {
      bgColor: '#0B0E18',
      bgGradientTo: '#1E293B',
      layers: [
        {
          id: 'l_sp_bar',
          name: 'Accent',
          kind: 'rect',
          x: 0,
          y: 0,
          w: 18,
          h: 500,
          rotation: 0,
          opacity: 1,
          color: '#FFB800',
          radius: 0,
          visible: true,
          locked: false,
        },
        {
          id: 'l_sp_t',
          name: 'Annonce',
          kind: 'text',
          x: 68,
          y: 160,
          w: 760,
          h: 72,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          text: 'PARTENAIRE OFFICIEL SONORA',
          fontSize: 42,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
        {
          id: 'l_sp_c',
          name: 'CTA',
          kind: 'text',
          x: 70,
          y: 256,
          w: 620,
          h: 36,
          rotation: 0,
          opacity: 0.9,
          color: '#1DB954',
          text: 'Découvrez nos offres exclusives sur la plateforme.',
          fontSize: 22,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 'bold',
          visible: true,
          locked: false,
        },
      ],
    },
  },
  {
    kind: 'AppIconEditor',
    label: 'AppIconEditor',
    category: 'icon',
    width: 512,
    height: 512,
    description: 'Icône Android, PWA et favicon multi-formats',
    defaultScene: {
      bgColor: '#0B0816',
      bgGradientTo: '#241152',
      layers: [
        {
          id: 'l_ic_r',
          name: 'Bordure',
          kind: 'rect',
          x: 34,
          y: 34,
          w: 444,
          h: 444,
          rotation: 0,
          opacity: 1,
          color: '#1DB954',
          radius: 96,
          visible: true,
          locked: false,
        },
        {
          id: 'l_ic_s',
          name: 'Symbole',
          kind: 'star',
          x: 136,
          y: 136,
          w: 240,
          h: 240,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          visible: true,
          locked: false,
        },
      ],
    },
  },
  {
    kind: 'AdminInterfaceThemeEditor',
    label: 'AdminInterfaceThemeEditor',
    category: 'banner',
    width: 960,
    height: 520,
    description: 'Palette chromatique et thème visuel de la console',
    defaultScene: {
      bgColor: '#090612',
      bgGradientTo: '#130E24',
      layers: [
        {
          id: 'l_th_1',
          name: 'Primaire Vert',
          kind: 'rect',
          x: 72,
          y: 140,
          w: 180,
          h: 200,
          rotation: 0,
          opacity: 1,
          color: '#1DB954',
          radius: 20,
          visible: true,
          locked: false,
        },
        {
          id: 'l_th_2',
          name: 'Violet Sonora',
          kind: 'rect',
          x: 280,
          y: 140,
          w: 180,
          h: 200,
          rotation: 0,
          opacity: 1,
          color: '#8B2DF5',
          radius: 20,
          visible: true,
          locked: false,
        },
        {
          id: 'l_th_3',
          name: 'Or Awards',
          kind: 'rect',
          x: 488,
          y: 140,
          w: 180,
          h: 200,
          rotation: 0,
          opacity: 1,
          color: '#FFB800',
          radius: 20,
          visible: true,
          locked: false,
        },
        {
          id: 'l_th_4',
          name: 'Surface Nuit',
          kind: 'rect',
          x: 696,
          y: 140,
          w: 180,
          h: 200,
          rotation: 0,
          opacity: 1,
          color: '#1E1638',
          radius: 20,
          visible: true,
          locked: false,
        },
        {
          id: 'l_th_t',
          name: 'Titre palette',
          kind: 'text',
          x: 72,
          y: 62,
          w: 620,
          h: 50,
          rotation: 0,
          opacity: 1,
          color: '#FFFFFF',
          text: 'THÈME CONSOLE SONORA',
          fontSize: 36,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: '900',
          visible: true,
          locked: false,
        },
      ],
    },
  },
];

export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
export const ALLOWED_VIDEO_MIMES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const MAX_IMAGE_INPUT_BYTES = 18 * 1024 * 1024; // 18 Mo avant optimisation
export const MAX_VIDEO_INPUT_BYTES = 150 * 1024 * 1024; // 150 Mo stockage local IndexedDB

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 o';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export function validateMediaFile(file: File): {
  kind: 'image' | 'video';
  error?: string;
} {
  const isImage =
    ALLOWED_IMAGE_MIMES.includes(file.type) || /\.(jpg|jpeg|png|webp|svg)$/i.test(file.name);
  const isVideo =
    ALLOWED_VIDEO_MIMES.includes(file.type) || /\.(mp4|webm|mov)$/i.test(file.name);

  if (!isImage && !isVideo) {
    return {
      kind: 'image',
      error: 'Format non autorisé. Utilisez JPG, PNG, WebP, SVG, MP4, WebM ou MOV.',
    };
  }
  if (isImage && file.size > MAX_IMAGE_INPUT_BYTES) {
    return {
      kind: 'image',
      error: 'Image trop volumineuse (max 18 Mo avant compression).',
    };
  }
  if (isVideo && file.size > MAX_VIDEO_INPUT_BYTES) {
    return {
      kind: 'video',
      error: 'Vidéo trop volumineuse (max 150 Mo en stockage local navigateur).',
    };
  }
  return { kind: isVideo ? 'video' : 'image' };
}
