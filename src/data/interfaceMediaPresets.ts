import {
  BrandAssetFormat,
  BrandAssetKind,
  BrandAssetStatus,
  InterfaceRefStatus,
  InterfaceReference,
  UiSpecEnginePolicy,
} from '../types';

export const SPEC_CODE = 'SON-INTERFACE-MEDIA-004';

export const DEFAULT_UI_SPEC_POLICY: UiSpecEnginePolicy = {
  id: 'default',
  specCode: SPEC_CODE,
  FIXED_LAYOUT: true,
  NO_AUTONOMOUS_REDESIGN: true,
  COMPONENT_SPEC: 'REQUIRED',
  REFERENCE_IMAGE_REQUIRED: true,
  RESPONSIVE_LAYOUT: 'REQUIRED',
  DESIGN_APPROVAL_REQUIRED: true,
  NO_UNAPPROVED_COMPONENT_REPLACEMENT: true,
  founderLocked: true,
  updatedByEmail: 'system',
};

export const INTERFACE_STATUS_LABELS: Record<InterfaceRefStatus, { label: string; color: string }> = {
  draft: { label: 'Brouillon', color: 'bg-zinc-800 text-zinc-300 border-zinc-700' },
  pending_approval: {
    label: 'En attente du fondateur',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  approved: {
    label: 'Validée & verrouillée',
    color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  revision_requested: {
    label: 'Modification demandée',
    color: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  },
  rejected: {
    label: 'Refusée',
    color: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  },
};

export const BRAND_STATUS_LABELS: Record<BrandAssetStatus, { label: string; color: string }> = {
  draft: { label: 'Brouillon', color: 'bg-zinc-800 text-zinc-300 border-zinc-700' },
  pending_approval: {
    label: 'En attente du fondateur',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  approved: {
    label: 'Acceptée',
    color: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  revision_requested: {
    label: 'Modification demandée',
    color: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  },
  rejected: {
    label: 'Refusée',
    color: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  },
  final_validated: {
    label: 'Version définitive validée',
    color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  published: {
    label: 'Publiée en direct',
    color: 'bg-[#1DB954]/20 text-[#1ed760] border-[#1DB954]/50',
  },
};

export const SONORA_INTERFACES_LIST = [
  'Accueil & Découverte',
  'Lecteur Audio Plein Écran',
  'Barre de Lecture Persistante',
  'Studio Artiste',
  'Publication de Chanson (Spotify-style)',
  'Bibliothèque & Playlists',
  'Profil Artiste Certifié',
  'Réseau Social Vidéo',
  'Écosystème & Grammy Awards',
  '12 Organisations Prioritaires',
  'Portail Annonceurs & Publicités',
  'Console Administration Centrale',
  'Authentification & Onboarding',
];

export const REFERENCE_PLATFORMS_LIST = [
  'Spotify',
  'Spotify for Artists',
  'YouTube Music',
  'Apple Music',
  'TikTok',
  'Deezer',
  'Boomplay',
  'Audiomack',
  'SoundCloud',
  'Autre référence',
];

export const CAHIER_REFS_LIST = [
  'Cahier n° 1 — Streaming & Lecteur',
  'Cahier n° 2 — Créateurs & Abonnements',
  'Cahier n° 3 — Publicité & Monétisation',
  'Cahier n° 4 — Administration & Sécurité',
  'SON-INTERFACE-MEDIA-004 — Références & Identité',
];

export interface BrandKindMeta {
  kind: BrandAssetKind;
  label: string;
  usage: string;
  width: number;
  height: number;
}

export const BRAND_ASSET_KINDS: BrandKindMeta[] = [
  { kind: 'main_logo', label: 'Logo principal', usage: 'Identité officielle complète (symbole + mot-symbole)', width: 640, height: 220 },
  { kind: 'brand_symbol', label: 'Symbole de la marque', usage: 'Emblème autonome onde + boussole + orbite', width: 512, height: 512 },
  { kind: 'horizontal_logo', label: 'Version horizontale', usage: 'En-tête web, barre latérale, bannières larges', width: 720, height: 180 },
  { kind: 'vertical_logo', label: 'Version verticale', usage: 'Affiches, splash mobile, certificats Awards', width: 420, height: 480 },
  { kind: 'light_version', label: 'Version claire', usage: 'Sur fonds sombres (#0B0816, noir, nuit)', width: 640, height: 200 },
  { kind: 'dark_version', label: 'Version sombre', usage: 'Sur fonds clairs, presse, factures & documents', width: 640, height: 200 },
  { kind: 'monochrome_version', label: 'Version monochrome', usage: 'Gravure trophée, filigrane, impression 1 couleur', width: 640, height: 200 },
  { kind: 'android_icon', label: 'Icône Android', usage: 'Icône applicative adaptative 512×512', width: 512, height: 512 },
  { kind: 'web_favicon', label: 'Favicon web', usage: 'Onglet navigateur & raccourci PWA 256×256', width: 256, height: 256 },
  { kind: 'small_screen_logo', label: 'Version petits écrans', usage: 'Mobile compact, notification & barre basse', width: 280, height: 120 },
];

export interface LogoBuilderOptions {
  brandName: string;
  tagline?: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates original vector SVG artwork for Sonora symbolizing:
 * - Musique (barres et arcs d'onde sonore harmoniques)
 * - Découverte (étincelle / boussole directionnelle au centre)
 * - Mouvement (orbite ascendante dynamique)
 * - Connexion (anneau continu unissant créateurs et auditeurs)
 */
export function buildSonoraLogoSvg(kind: BrandAssetKind, opts: LogoBuilderOptions): string {
  const safeName = escapeXml((opts.brandName || 'SONORA').trim().toUpperCase());
  const safeTagline = escapeXml((opts.tagline || 'MUSIQUE · DÉCOUVERTE · CONNEXION').trim());

  const isMonochrome = kind === 'monochrome_version';
  const isDarkVersion = kind === 'dark_version';
  const isLightVersion = kind === 'light_version';

  const primary = isMonochrome ? '#FFFFFF' : opts.primaryColor || '#1DB954';
  const secondary = isMonochrome ? '#D4D4D8' : opts.secondaryColor || '#8B2DF5';
  const bg = isDarkVersion
    ? '#FFFFFF'
    : isLightVersion
      ? '#0B0816'
      : isMonochrome
        ? '#111111'
        : opts.backgroundColor || '#0B0816';
  const textColor = isDarkVersion ? '#0B0816' : '#FFFFFF';
  const subTextColor = isDarkVersion ? '#3F3F46' : isMonochrome ? '#A1A1AA' : '#C4B5FD';
  const gradId = `sonoraGrad_${kind}`;

  const symbolGlyph = (cx: number, cy: number, scale: number) => `
    <g transform="translate(${cx}, ${cy}) scale(${scale})">
      <!-- Connexion: anneau orbital ouvert -->
      <path d="M -52 -12 A 54 54 0 1 1 -18 50" fill="none" stroke="url(#${gradId})" stroke-width="7.5" stroke-linecap="round"/>
      <!-- Mouvement: onde ascendante -->
      <path d="M -42 18 Q -16 -34 12 -10 T 46 -26" fill="none" stroke="${secondary}" stroke-width="6" stroke-linecap="round" opacity="0.9"/>
      <!-- Musique: barres harmoniques -->
      <rect x="-26" y="-8" width="8" height="28" rx="4" fill="${primary}"/>
      <rect x="-10" y="-26" width="8" height="52" rx="4" fill="url(#${gradId})"/>
      <rect x="6" y="-18" width="8" height="40" rx="4" fill="${primary}"/>
      <rect x="22" y="-10" width="8" height="24" rx="4" fill="${secondary}"/>
      <!-- Découverte: étoile-boussole -->
      <path d="M 38 -36 L 41 -28 L 49 -25 L 41 -22 L 38 -14 L 35 -22 L 27 -25 L 35 -28 Z" fill="${textColor}"/>
    </g>
  `;

  const defs = `
    <defs>
      <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${primary}"/>
        <stop offset="100%" stop-color="${secondary}"/>
      </linearGradient>
    </defs>
  `;

  switch (kind) {
    case 'brand_symbol':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="${safeName} Symbole">
        ${defs}
        <rect width="512" height="512" rx="112" fill="${bg}"/>
        <circle cx="256" cy="256" r="196" fill="none" stroke="url(#${gradId})" stroke-width="4" opacity="0.3"/>
        ${symbolGlyph(256, 260, 2.5)}
      </svg>`;

    case 'android_icon':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="${safeName} Android">
        ${defs}
        <rect width="512" height="512" rx="120" fill="${bg}"/>
        <rect x="28" y="28" width="456" height="456" rx="98" fill="none" stroke="url(#${gradId})" stroke-width="6" opacity="0.5"/>
        ${symbolGlyph(256, 262, 2.3)}
      </svg>`;

    case 'web_favicon':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-label="${safeName} Favicon">
        ${defs}
        <rect width="256" height="256" rx="56" fill="${bg}"/>
        ${symbolGlyph(128, 130, 1.45)}
      </svg>`;

    case 'vertical_logo':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 480" width="420" height="480" role="img" aria-label="${safeName} Vertical">
        ${defs}
        <rect width="420" height="480" rx="36" fill="${bg}"/>
        ${symbolGlyph(210, 175, 1.85)}
        <text x="210" y="346" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="56" font-weight="900" letter-spacing="6" fill="${textColor}">${safeName}</text>
        <text x="210" y="388" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="14" font-weight="700" letter-spacing="3.5" fill="${subTextColor}">${safeTagline}</text>
      </svg>`;

    case 'horizontal_logo':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 180" width="720" height="180" role="img" aria-label="${safeName} Horizontal">
        ${defs}
        <rect width="720" height="180" rx="28" fill="${bg}"/>
        ${symbolGlyph(104, 92, 0.95)}
        <text x="192" y="96" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="60" font-weight="900" letter-spacing="8" fill="${textColor}">${safeName}</text>
        <text x="196" y="130" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="14" font-weight="700" letter-spacing="3.5" fill="${subTextColor}">${safeTagline}</text>
      </svg>`;

    case 'small_screen_logo':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 120" width="280" height="120" role="img" aria-label="${safeName} Compact">
        ${defs}
        <rect width="280" height="120" rx="22" fill="${bg}"/>
        ${symbolGlyph(62, 62, 0.65)}
        <text x="116" y="73" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="34" font-weight="900" letter-spacing="3" fill="${textColor}">${safeName}</text>
      </svg>`;

    case 'main_logo':
    case 'light_version':
    case 'dark_version':
    case 'monochrome_version':
    default:
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 220" width="640" height="220" role="img" aria-label="${safeName}">
        ${defs}
        <rect width="640" height="220" rx="32" fill="${bg}"/>
        ${symbolGlyph(118, 112, 1.15)}
        <text x="216" y="114" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="62" font-weight="900" letter-spacing="7" fill="${textColor}">${safeName}</text>
        <text x="220" y="152" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="13.5" font-weight="700" letter-spacing="3" fill="${subTextColor}">${safeTagline}</text>
      </svg>`;
  }
}

export function svgMarkupToDataUrl(svgMarkup: string): string {
  const bytes = new TextEncoder().encode(svgMarkup);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export async function rasterizeSvgToDataUrl(
  svgMarkup: string,
  format: 'png' | 'jpeg',
  width: number,
  height: number,
  backgroundColor = '#0B0816',
  maxChars = 155000
): Promise<string> {
  const svgUrl = svgMarkupToDataUrl(svgMarkup);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Impossible de rendre le SVG en image.'));
    img.src = svgUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible.');
  if (format === 'jpeg') {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  let quality = 0.9;
  let dataUrl = canvas.toDataURL(mime, quality);
  while (dataUrl.length > maxChars && quality > 0.35 && format === 'jpeg') {
    quality -= 0.12;
    dataUrl = canvas.toDataURL(mime, quality);
  }
  if (dataUrl.length > maxChars && format === 'png') {
    // Fallback to JPEG compression if PNG exceeds Firestore limit
    return rasterizeSvgToDataUrl(svgMarkup, 'jpeg', Math.round(width * 0.8), Math.round(height * 0.8), backgroundColor, maxChars);
  }
  return dataUrl;
}

export async function compressImageFileToDataUrl(
  file: File,
  maxWidth = 1000,
  maxChars = 175000,
  preferredMime: 'image/jpeg' | 'image/png' = 'image/jpeg'
): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(file);
  });

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Format image non reconnu.'));
    img.src = rawUrl;
  });

  let width = img.naturalWidth || 800;
  let height = img.naturalHeight || 600;
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible.');
  if (preferredMime === 'image/jpeg') {
    ctx.fillStyle = '#0B0816';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.82;
  let mime: 'image/jpeg' | 'image/png' = preferredMime;
  let output = canvas.toDataURL(mime, quality);
  while (output.length > maxChars && quality > 0.3) {
    mime = 'image/jpeg';
    quality -= 0.1;
    output = canvas.toDataURL(mime, quality);
  }
  if (output.length > maxChars) {
    // Second pass at smaller scale
    canvas.width = Math.max(320, Math.round(width * 0.65));
    canvas.height = Math.max(200, Math.round(height * 0.65));
    const ctx2 = canvas.getContext('2d');
    if (ctx2) {
      ctx2.fillStyle = '#0B0816';
      ctx2.fillRect(0, 0, canvas.width, canvas.height);
      ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
      output = canvas.toDataURL('image/jpeg', 0.62);
    }
  }
  return output;
}

export function triggerDownload(urlOrContent: string, filename: string, isRawSvg = false) {
  let href = urlOrContent;
  let revoke = false;
  if (isRawSvg) {
    const blob = new Blob([urlOrContent], { type: 'image/svg+xml;charset=utf-8' });
    href = URL.createObjectURL(blob);
    revoke = true;
  }
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (revoke) {
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
}

export function formatToExtension(format: BrandAssetFormat): string {
  return format === 'jpeg' ? 'jpg' : format;
}

export interface RuleCheckResult {
  rule: string;
  label: string;
  passed: boolean;
  blocking: boolean;
  detail: string;
}

/**
 * SONORA_UI_SPECIFICATION_ENGINE compliance evaluator.
 * Checks an interface reference against all 7 mandatory rules before approval/lock.
 */
export function evaluateInterfaceCompliance(
  ref: Partial<InterfaceReference>,
  policy: UiSpecEnginePolicy
): {
  isCompliant: boolean;
  passedCount: number;
  totalCount: number;
  checks: RuleCheckResult[];
} {
  const hasImage = Boolean(ref.referenceImageDataUrl && ref.referenceImageDataUrl.length > 30);
  const hasComponents = Array.isArray(ref.requiredComponents) && ref.requiredComponents.length > 0;
  const hasResponsive =
    Boolean(ref.mobileRules && ref.mobileRules.trim().length >= 8) &&
    Boolean(ref.tabletRules && ref.tabletRules.trim().length >= 8) &&
    Boolean(ref.desktopRules && ref.desktopRules.trim().length >= 8);
  const hasLayoutSpec = Boolean(
    ref.displayDimensions && ref.displayDimensions.trim().length >= 5 && ref.displayRules && ref.displayRules.trim().length >= 5
  );
  const hasApproval = ref.status === 'approved';
  const isLocked = Boolean(ref.isLocked);

  const checks: RuleCheckResult[] = [
    {
      rule: 'FIXED_LAYOUT',
      label: 'Mise en page figée',
      passed: !policy.FIXED_LAYOUT || hasLayoutSpec,
      blocking: policy.FIXED_LAYOUT,
      detail: hasLayoutSpec
        ? 'Dimensions et règles d’affichage renseignées.'
        : 'Renseigner les dimensions et règles d’affichage fixes.',
    },
    {
      rule: 'NO_AUTONOMOUS_REDESIGN',
      label: 'Pas de refonte autonome IA',
      passed: !policy.NO_AUTONOMOUS_REDESIGN || isLocked || ref.status === 'pending_approval',
      blocking: false,
      detail: isLocked
        ? 'Interface verrouillée contre toute modification arbitraire.'
        : 'En attente de validation fondateur pour verrouillage définitif.',
    },
    {
      rule: 'COMPONENT_SPEC',
      label: 'Liste des composants requis',
      passed: policy.COMPONENT_SPEC !== 'REQUIRED' || hasComponents,
      blocking: policy.COMPONENT_SPEC === 'REQUIRED',
      detail: hasComponents
        ? `${ref.requiredComponents?.length} composant(s) spécifié(s).`
        : 'Ajouter au moins un composant obligatoire.',
    },
    {
      rule: 'REFERENCE_IMAGE_REQUIRED',
      label: 'Capture d’écran de référence',
      passed: !policy.REFERENCE_IMAGE_REQUIRED || hasImage,
      blocking: policy.REFERENCE_IMAGE_REQUIRED,
      detail: hasImage
        ? 'Capture visuelle jointe.'
        : 'Importer la capture d’écran exacte avant validation.',
    },
    {
      rule: 'RESPONSIVE_LAYOUT',
      label: 'Règles mobile, tablette & ordinateur',
      passed: policy.RESPONSIVE_LAYOUT !== 'REQUIRED' || hasResponsive,
      blocking: policy.RESPONSIVE_LAYOUT === 'REQUIRED',
      detail: hasResponsive
        ? 'Mobile, tablette et ordinateur documentés.'
        : 'Compléter les 3 règles responsives (mobile, tablette, ordinateur).',
    },
    {
      rule: 'DESIGN_APPROVAL_REQUIRED',
      label: 'Validation explicite du fondateur',
      passed: !policy.DESIGN_APPROVAL_REQUIRED || hasApproval,
      blocking: false,
      detail: hasApproval
        ? 'Validée par le fondateur.'
        : 'En attente de la décision explicite du fondateur.',
    },
    {
      rule: 'NO_UNAPPROVED_COMPONENT_REPLACEMENT',
      label: 'Protection contre le remplacement non approuvé',
      passed: !policy.NO_UNAPPROVED_COMPONENT_REPLACEMENT || !hasApproval || isLocked,
      blocking: false,
      detail:
        !hasApproval || isLocked
          ? 'Composants protégés : toute révision exige une nouvelle proposition.'
          : 'Verrouiller l’interface pour empêcher tout remplacement.',
    },
  ];

  const blockingFailures = checks.filter((c) => c.blocking && !c.passed);
  const passedCount = checks.filter((c) => c.passed).length;
  return {
    isCompliant: blockingFailures.length === 0,
    passedCount,
    totalCount: checks.length,
    checks,
  };
}

export const INITIAL_INTERFACE_REFERENCE_TEMPLATES: Omit<
  InterfaceReference,
  'id' | 'createdByEmail' | 'updatedAt'
>[] = [
  {
    specCode: SPEC_CODE,
    title: 'Accueil & Découverte Musicale',
    referencePlatform: 'Spotify',
    sonoraInterface: 'Accueil & Découverte',
    cahierRef: 'Cahier n° 1 — Streaming & Lecteur',
    referenceImageDataUrl: '',
    technicalDescription:
      'Page principale sombre à fort contraste avec bannière héroïque, rangées horizontales de catalogues, cartes pochettes carrées et accès direct aux tendances.',
    displayDimensions: 'Desktop 1440×900 · Tablette 768×1024 · Mobile 390×844',
    displayRules: 'Grille fixe 5 colonnes sur desktop, 3 sur tablette, 2 sur mobile. Espacement 16px, rayon carte 12px.',
    requiredComponents: ['Sidebar fixe', 'Bannière Hero', 'Cartes Pochettes', 'Barre Recherche', 'Bouton Publier une chanson'],
    expectedInteractions: 'Lecture immédiate au survol/clic, défilement horizontal fluide, filtre genre dynamique.',
    mobileRules: 'Navigation basse sticky, grille 2 colonnes, bouton Publier compact dans l’en-tête.',
    tabletRules: 'Menu latéral réduit ou repliable, grille 3 colonnes, lecteur bas persistant.',
    desktopRules: 'Barre latérale fixe 240px à gauche, zone principale scrollable, barre de lecture pleine largeur en bas.',
    status: 'pending_approval',
    isLocked: false,
    version: 1,
    founderNote: 'Spécification reconstituée — en attente de capture d’écran exacte et de validation du fondateur.',
    versionHistory: [],
  },
  {
    specCode: SPEC_CODE,
    title: 'Studio de Publication Artiste',
    referencePlatform: 'Spotify for Artists',
    sonoraInterface: 'Publication de Chanson (Spotify-style)',
    cahierRef: 'Cahier n° 2 — Créateurs & Abonnements',
    referenceImageDataUrl: '',
    technicalDescription:
      'Parcours guidé en 5 étapes (Audio, Visuel & Médias, Crédits & Paroles, Vente & Droits, Validation) avec carte d’aperçu en temps réel et accès illimité administrateur.',
    displayDimensions: 'Desktop 1280×800 · Tablette 768×1024 · Mobile 390×844',
    displayRules: 'Disposition 2 colonnes sur desktop (formulaire + aperçu live sticky), colonne unique empilée sur mobile.',
    requiredComponents: ['Stepper 5 étapes', 'Zone Drag & Drop Audio', 'Prévisualisation HTML5', 'Aperçu Carte Spotify', 'Liste Brouillons'],
    expectedInteractions: 'Sauvegarde brouillon, navigation libre entre étapes, lecture test audio local, publication immédiate.',
    mobileRules: 'Stepper horizontal scrollable, carte aperçu placée sous le formulaire, boutons pleine largeur.',
    tabletRules: 'Formulaire plein écran avec barre de progression claire et aperçu compact en bas.',
    desktopRules: 'Formulaire 65% gauche, aperçu live sticky 35% droite, accès direct depuis l’en-tête global.',
    status: 'pending_approval',
    isLocked: false,
    version: 1,
    founderNote: 'Spécification reconstituée — en attente de capture d’écran exacte et de validation du fondateur.',
    versionHistory: [],
  },
];
