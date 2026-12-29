import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'La variable GEMINI_API_KEY n’est pas encore configurée sur le serveur. Ajoutez-la dans votre fichier .env ou vos variables d’hébergement.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'Sonora API',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  // AI Agent 1: Automatic Trace Africa-style Chart Ranking per Category & Global
  app.post('/api/ai/rank-charts', async (req, res) => {
    try {
      const { agentType = 'trace_global', category = 'Global', tracks = [] } = req.body ?? {};
      if (!Array.isArray(tracks) || tracks.length === 0) {
        res.status(400).json({ error: 'Aucun titre fourni pour établir le classement.' });
        return;
      }

      const compactTracks = tracks.slice(0, 40).map((t: Record<string, unknown>) => ({
        id: String(t.id || ''),
        title: String(t.title || ''),
        artistName: String(t.artistName || ''),
        genre: String(t.genre || 'Afrobeats'),
        playsCount: Number(t.playsCount || 0),
        likesCount: Number(t.likesCount || 0),
        retentionPct: Number(t.retentionPct || 70),
      }));

      const roleInstructions: Record<string, string> = {
        trace_global:
          "Tu es l'Agent IA Chef d'Antenne de Sonora (style Trace Africa). Tu construis le Top Classement Global officiel en valorisant les écoutes, les likes, la rétention et l'impact culturel. Désigne clairement le Vainqueur #1 et explique pourquoi il domine le classement.",
        category_ranker: `Tu es l'Agent IA spécialiste de la catégorie "${category}". Analyse uniquement les titres pertinents (ou priorise ceux de cette catégorie) pour établir un Top dynamique façon émission musicale africaine et internationale.`,
        discovery_radar:
          "Tu es l'Agent IA Découverte & Révélation. Repère les titres au meilleur ratio likes/écoutes et rétention élevée pour couronner la révélation du moment.",
        boost_advisor:
          "Tu es l'Agent IA Stratégie & Boost. Classe les titres ayant le plus fort potentiel de viralité si on leur applique un boost d'accueil ou un boost de catégorie.",
      };

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `${roleInstructions[String(agentType)] || roleInstructions.trace_global}
Réponds strictement en français avec un JSON conforme au schéma demandé. Utilise exclusivement les trackId fournis dans la liste. Attribue un score sur 100, un badge de mouvement ("+2", "+1", "=", "NEW", "-1"), un court commentaire éditorial dynamique façon présentateur Trace Africa, et un champ detailedReason expliquant avec précision pourquoi le titre occupe cette place exacte (écoutes, likes, ratio d'engagement, rétention).`,
        input: `Voici les titres actuels de la plateforme Sonora :\n${JSON.stringify(compactTracks, null, 2)}\n\nGénère le classement officiel (${category}) avec les meilleurs titres (jusqu'à 8 places), un titre de classement accrocheur, un résumé éditorial et une annonce vocale prête à être lue à l'antenne.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              chartTitle: { type: 'string' },
              editorialSummary: { type: 'string' },
              voiceAnnouncement: { type: 'string' },
              winnerTrackId: { type: 'string' },
              winnerReason: { type: 'string' },
              entries: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    rank: { type: 'integer' },
                    trackId: { type: 'string' },
                    score: { type: 'number' },
                    movement: { type: 'string' },
                    comment: { type: 'string' },
                    detailedReason: { type: 'string' },
                  },
                  required: ['rank', 'trackId', 'score', 'movement', 'comment', 'detailedReason'],
                },
              },
            },
            required: [
              'chartTitle',
              'editorialSummary',
              'voiceAnnouncement',
              'winnerTrackId',
              'winnerReason',
              'entries',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Réponse vide de l’agent IA.' });
        return;
      }

      res.json(JSON.parse(raw));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI rank-charts error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // AI Agent 2: Suggest compelling advantages, limits & marketing copy for a custom plan or boost
  app.post('/api/ai/assist-plan', async (req, res) => {
    try {
      const { goal = 'Créer une nouvelle offre créateur', currencySymbol = 'FCFA' } = req.body ?? {};
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          "Tu es l'assistant stratégique de l'administrateur Sonora (plateforme musicale généreuse et gratuite pour les bases, avec des options Pro et Boosts facultatifs). Réponds uniquement en français au format JSON strict.",
        input: `Propose une offre pertinente pour : "${goal}". Devise utilisée : ${currencySymbol}.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              tagline: { type: 'string' },
              suggestedPrice: { type: 'number' },
              features: { type: 'array', items: { type: 'string' } },
              monthlyUploads: { type: 'integer' },
              boostCredits: { type: 'integer' },
              aiInsightsPerMonth: { type: 'integer' },
            },
            required: [
              'name',
              'tagline',
              'suggestedPrice',
              'features',
              'monthlyUploads',
              'boostCredits',
              'aiInsightsPerMonth',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Réponse vide de l’assistant IA.' });
        return;
      }
      res.json(JSON.parse(raw));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI assist-plan error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // AI Agent 3: 24/7 Operations Supervisors (Moderation, Sponsors, New Talents, Grants/Bourses, Growth, Style Radar)
  app.post('/api/ai/operations', async (req, res) => {
    try {
      const {
        agentId = 'ops_health',
        tracksCount = 0,
        usersCount = 0,
        pendingPayments = 0,
        pendingVerifications = 0,
        sponsorsCount = 0,
        currencySymbol = 'FCFA',
        upcomingStyles = [],
        emergingTracks = [],
      } = req.body ?? {};

      const agentRoles: Record<string, string> = {
        ops_health:
          "Agent Responsable 24/7 (Supervision Générale) : évalue la santé globale de Sonora, les validations en attente et propose 3 actions prioritaires concrètes.",
        ops_moderation:
          "Agent Modération & Qualité : contrôle les risques sur les dépôts, demandes de vérification artiste et cohérence des titres publiés.",
        ops_sponsors:
          "Agent Sponsors & Revenus Partenaires : recommande des idées de campagnes publicitaires, sponsors et promotions à lancer pour monétiser sans nuire à la gratuité.",
        ops_styles:
          "Agent Veille Styles Musicaux Futurs : identifie 3 styles musicaux émergents pertinents à préparer dans le catalogue futur de Sonora.",
        ops_support:
          "Agent Croissance & Support Artistes : rédige un court message de bienvenue et d'accompagnement destiné aux artistes récemment inscrits.",
        ops_talents:
          "Agent Révélation Nouveaux Talents : analyse les titres émergents de Sonora et met en avant les nouveaux talents les plus prometteurs dans le champ talentSpotlights avec un motif concret pour chaque artiste (ratio likes/écoutes, rétention, style).",
        ops_grants:
          "Agent Bourses & Soutiens Artistes : propose 3 bourses ou programmes de financement/soutien concrets (en devise indiquée) destinés à propulser les jeunes talents et artistes indépendants sur Sonora, dans le champ grantProposals.",
      };

      const compactEmerging = Array.isArray(emergingTracks)
        ? emergingTracks.slice(0, 15).map((t: Record<string, unknown>) => ({
            title: String(t.title || ''),
            artistName: String(t.artistName || ''),
            genre: String(t.genre || ''),
            playsCount: Number(t.playsCount || 0),
            likesCount: Number(t.likesCount || 0),
            retentionPct: Number(t.retentionPct || 75),
          }))
        : [];

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `${agentRoles[String(agentId)] || agentRoles.ops_health}
Réponds uniquement en français en JSON strict conforme au schéma.`,
        input: `État temps réel de Sonora :
- Devise : ${currencySymbol}
- Titres publiés : ${tracksCount}
- Utilisateurs : ${usersCount}
- Dépôts de paiement en attente : ${pendingPayments}
- Vérifications artiste en attente : ${pendingVerifications}
- Campagnes sponsors actives : ${sponsorsCount}
- Styles futurs déjà listés : ${JSON.stringify(upcomingStyles)}
- Artistes & titres à analyser : ${JSON.stringify(compactEmerging)}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              status: { type: 'string', enum: ['ok', 'warning', 'action'] },
              recommendations: { type: 'array', items: { type: 'string' } },
              suggestedNewStyles: { type: 'array', items: { type: 'string' } },
              talentSpotlights: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    artistName: { type: 'string' },
                    trackTitle: { type: 'string' },
                    reason: { type: 'string' },
                    action: { type: 'string' },
                  },
                  required: ['artistName', 'trackTitle', 'reason', 'action'],
                },
              },
              grantProposals: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    amountLabel: { type: 'string' },
                    eligibility: { type: 'string' },
                    objective: { type: 'string' },
                    targetArtist: { type: 'string' },
                  },
                  required: ['title', 'amountLabel', 'eligibility', 'objective'],
                },
              },
            },
            required: ['summary', 'status', 'recommendations'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Réponse vide de l’agent opérationnel.' });
        return;
      }
      res.json(JSON.parse(raw));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI operations error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Real Web Image Search helper (Wikimedia Commons + Openverse — zero fake URLs)
  interface WebImageResult {
    id: string;
    title: string;
    imageUrl: string;
    thumbUrl: string;
    sourceUrl: string;
    author: string;
    license: string;
    sourceName: string;
  }

  function detectImageIntent(text: string): boolean {
    const q = text.toLowerCase();
    return /\b(image|images|photo|photos|visuel|visuels|affiche|affiches|illustration|illustrations|picture|pictures|montre[- ]moi|affiche[- ]moi|trouve.*image|cherche.*image|trouve.*photo|cherche.*photo|trophée|trophees|bannière|logo|pochette|concert|scène|fond)\b/i.test(
      q
    );
  }

  async function extractSearchKeywords(rawQuery: string): Promise<string> {
    const cleaned = rawQuery
      .replace(/\b(montre[- ]moi|affiche[- ]moi|cherche[- ]moi|trouve[- ]moi|trouver|chercher|afficher|donne[- ]moi|je veux|peux[- ]tu|des images de|une image de|des photos de|une photo de|images de|photos de|sur internet|du web|de l'internet|s'il te plaît|stp|svp)\b/gi, ' ')
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 90);
    if (cleaned.length >= 2) return cleaned;
    return rawQuery.slice(0, 90).trim();
  }

  async function searchRealWebImages(rawQuery: string, maxResults = 8): Promise<WebImageResult[]> {
    const keywords = await extractSearchKeywords(rawQuery);
    if (!keywords) return [];
    const results: WebImageResult[] = [];
    const seen = new Set<string>();

    // Source 1: Openverse API (free, CC-licensed real internet photos)
    try {
      const ovUrl = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(keywords)}&page_size=${Math.min(10, maxResults)}&mature=false`;
      const ovResp = await fetch(ovUrl, {
        headers: { 'User-Agent': 'SonoraApp/1.0 (image-search)' },
        signal: AbortSignal.timeout(5500),
      });
      if (ovResp.ok) {
        const ovData = (await ovResp.json()) as {
          results?: Array<{
            id?: string;
            title?: string;
            url?: string;
            thumbnail?: string;
            foreign_landing_url?: string;
            creator?: string;
            license?: string;
          }>;
        };
        for (const item of ovData.results ?? []) {
          const imgUrl = typeof item.url === 'string' && item.url.startsWith('https://') ? item.url : '';
          const thumbUrl = typeof item.thumbnail === 'string' && item.thumbnail.startsWith('https://') ? item.thumbnail : imgUrl;
          if (!imgUrl || seen.has(imgUrl)) continue;
          seen.add(imgUrl);
          results.push({
            id: `ov_${item.id || results.length}`,
            title: String(item.title || keywords).slice(0, 100),
            imageUrl: imgUrl,
            thumbUrl,
            sourceUrl: typeof item.foreign_landing_url === 'string' ? item.foreign_landing_url : imgUrl,
            author: String(item.creator || 'Auteur Openverse').slice(0, 80),
            license: String(item.license || 'Licence libre').toUpperCase(),
            sourceName: 'Openverse',
          });
          if (results.length >= maxResults) return results;
        }
      }
    } catch {
      // Fall through to Wikimedia Commons
    }

    // Source 2: Wikimedia Commons API (verified public-domain / CC photos)
    try {
      const wmUrl = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=${Math.min(12, maxResults * 2)}&gsrsearch=${encodeURIComponent(keywords)}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=640`;
      const wmResp = await fetch(wmUrl, {
        headers: { 'User-Agent': 'SonoraApp/1.0 (image-search)' },
        signal: AbortSignal.timeout(5500),
      });
      if (wmResp.ok) {
        const wmData = (await wmResp.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                pageid?: number;
                title?: string;
                imageinfo?: Array<{
                  url?: string;
                  thumburl?: string;
                  descriptionurl?: string;
                  mime?: string;
                  width?: number;
                  height?: number;
                  extmetadata?: {
                    Artist?: { value?: string };
                    LicenseShortName?: { value?: string };
                  };
                }>;
              }
            >;
          };
        };
        for (const page of Object.values(wmData.query?.pages ?? {})) {
          const info = page.imageinfo?.[0];
          if (!info?.mime || !/^image\/(jpeg|png|webp)$/i.test(info.mime)) continue;
          const imgUrl = typeof info.url === 'string' && info.url.startsWith('https://') ? info.url : '';
          const thumbUrl = typeof info.thumburl === 'string' && info.thumburl.startsWith('https://') ? info.thumburl : imgUrl;
          if (!imgUrl || seen.has(imgUrl)) continue;
          seen.add(imgUrl);
          const cleanTitle = String(page.title || keywords)
            .replace(/^File:/i, '')
            .replace(/\.[^.]+$/, '')
            .replace(/_/g, ' ')
            .slice(0, 100);
          const rawArtist = String(info.extmetadata?.Artist?.value || 'Wikimedia Commons')
            .replace(/<[^>]+>/g, '')
            .trim()
            .slice(0, 80);
          results.push({
            id: `wm_${page.pageid || results.length}`,
            title: cleanTitle,
            imageUrl: imgUrl,
            thumbUrl,
            sourceUrl: typeof info.descriptionurl === 'string' ? info.descriptionurl : imgUrl,
            author: rawArtist || 'Wikimedia Commons',
            license: String(info.extmetadata?.LicenseShortName?.value || 'CC').slice(0, 40),
            sourceName: 'Wikimedia',
          });
          if (results.length >= maxResults) return results;
        }
      }
    } catch {
      // ignore fetch error
    }

    return results;
  }

  function extractCitations(steps: unknown): Array<{ url: string; title?: string }> {
    const out: Array<{ url: string; title?: string }> = [];
    const seen = new Set<string>();
    if (!Array.isArray(steps)) return out;
    for (const step of steps as Array<{ type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> }>) {
      if (step?.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block?.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann?.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
                seen.add(ann.url);
                out.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }
    return out.slice(0, 8);
  }

  // Dedicated endpoint for real web image search (used by AI chats, Research & Design Studio)
  app.post('/api/ai/search-images', async (req, res) => {
    try {
      const { query: rawQuery = '', limit = 8 } = req.body ?? {};
      const q = String(rawQuery || '').trim();
      if (q.length < 2) {
        res.status(400).json({ error: 'Veuillez saisir un mot-clé de recherche d’image.' });
        return;
      }
      const images = await searchRealWebImages(q, Math.max(1, Math.min(12, Number(limit) || 8)));
      res.json({ query: q, images });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Image search error:', msg);
      res.status(500).json({ error: `Erreur de recherche d’images : ${msg}` });
    }
  });

  // AI Agent 4: Admin Multi-Turn Research Chat (ChatGPT / Claude / Gemini style + Web Images & Grounding)
  app.post('/api/ai/research', async (req, res) => {
    try {
      const { messages = [], platformContext = {}, searchImages = false } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Veuillez poser une question.' });
        return;
      }

      const safeHistory = messages
        .slice(-16)
        .filter((m: Record<string, unknown>) => typeof m?.content === 'string' && m.content.trim().length > 0)
        .map((m: Record<string, unknown>) => ({
          type: m.role === 'assistant' ? ('model_output' as const) : ('user_input' as const),
          content: [{ type: 'text' as const, text: String(m.content).slice(0, 4000) }],
        }));

      if (safeHistory.length === 0) {
        res.status(400).json({ error: 'Message vide.' });
        return;
      }

      const lastUserText =
        [...messages].reverse().find((m: Record<string, unknown>) => m?.role === 'user')?.content || '';
      const wantsImages = Boolean(searchImages) || detectImageIntent(String(lastUserText));

      const ai = getGeminiClient();
      const [interaction, images] = await Promise.all([
        ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          tools: wantsImages ? [{ type: 'google_search' }] : undefined,
          system_instruction: `Tu es l'assistant de recherche stratégique intégré à l'administration de Sonora (plateforme musicale inspirée de Spotify et YouTube Studio).
Tu aides l'administrateur à se renseigner sur l'industrie musicale, le marketing, la découverte de nouveaux talents, les programmes de bourses/financement, les sponsors, la stratégie produit et les opérations.
Quand l'utilisateur demande des images ou photos, la plateforme affiche automatiquement de vraies images trouvées sur Internet juste sous ta réponse : commente-les utilement sans inventer d'URLs.
Réponds toujours en français de manière claire, structurée, concrète et professionnelle, sans inventer de fausses données privées.
Contexte plateforme actuel : ${JSON.stringify(platformContext)}.`,
          input: safeHistory,
        }),
        wantsImages ? searchRealWebImages(String(lastUserText), 6) : Promise.resolve([]),
      ]);

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Réponse vide de l’assistant de recherche.' });
        return;
      }
      const sources = extractCitations(interaction.steps);
      res.json({ reply, images, sources });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI research error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // AI Agent 5: Admin ↔ AI Catalog Agent Multi-Turn Adaptive Chat (ChatGPT / Claude / Gemini style + Web Images & Grounding)
  app.post('/api/ai/agent-chat', async (req, res) => {
    try {
      const { agent = null, agents = [], mode = 'single', messages = [], platformContext = {}, searchImages = false } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Veuillez écrire un message pour démarrer la discussion.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            "La clé serveur GEMINI_API_KEY n'est pas configurée. Ajoutez-la dans les variables d'environnement pour activer la discussion en direct.",
        });
        return;
      }

      const safeHistory = messages
        .slice(-24)
        .filter(
          (m: Record<string, unknown>) =>
            typeof m?.content === 'string' && String(m.content).trim().length > 0
        )
        .map((m: Record<string, unknown>) => ({
          type: m.role === 'assistant' ? ('model_output' as const) : ('user_input' as const),
          content: [{ type: 'text' as const, text: String(m.content).slice(0, 5000) }],
        }));

      if (safeHistory.length === 0) {
        res.status(400).json({ error: 'Message vide.' });
        return;
      }

      const lastUserText =
        [...messages].reverse().find((m: Record<string, unknown>) => m?.role === 'user')?.content || '';
      const wantsImages = Boolean(searchImages) || detectImageIntent(String(lastUserText));

      const safeContextStr = JSON.stringify(platformContext).slice(0, 6000);
      const isCouncil = mode === 'council' && Array.isArray(agents) && agents.length > 0;

      const systemInstruction = isCouncil
        ? `Tu orchestres le Conseil des Agents IA officiels de la plateforme SONORA.
Tu dois répondre comme un collaborateur de très haut niveau (clarté, nuance et profondeur dignes de ChatGPT, Claude et Gemini), en français, en t'adaptant exactement au style, au ton et aux priorités de l'administrateur.
Voici les agents actifs disponibles dans le catalogue temps réel :
${agents
  .slice(0, 12)
  .map(
    (a: Record<string, unknown>) =>
      `- ${String(a?.name || 'Agent')} (${String(a?.roleTitle || '')}, domaine: ${String(a?.domain || '')}, priorité: ${String(a?.priority || 'high')}, mode: ${String(a?.mode || 'realtime')}) — Directive active: ${String(a?.directive || '').slice(0, 350)}`
  )
  .join('\n')}

Règles strictes :
1. Fais intervenir uniquement les agents pertinents avec leur nom en début de section, puis propose une synthèse actionnable claire pour l'administrateur.
2. Appuie-toi uniquement sur le contexte réel ci-dessous ; n'invente jamais de statistiques, de revenus, de clics, d'utilisateurs ou d'emails fictifs.
3. Si l'administrateur donne une nouvelle règle ou correction, confirme-la clairement et propose une formulation prête à enregistrer comme nouvelle directive.
4. Quand l'administrateur demande des images ou photos, la plateforme affiche automatiquement de vraies images trouvées sur Internet juste sous ta réponse : guide-le sur leur usage sans inventer d'URLs.
5. Rappelle si besoin que les vidéos promotionnelles administratives ne modifient pas la règle des publications musicales ordinaires centrées sur l'audio.

Contexte réel de Sonora : ${safeContextStr}`
        : `Tu es "${String(agent?.name || 'Agent IA Sonora')}", ${String(agent?.roleTitle || 'Agent stratégique Sonora')}.
Domaine principal : ${String(agent?.domain || 'general')} | Domaines surveillés : ${Array.isArray(agent?.watchedDomains) ? agent.watchedDomains.join(', ') : 'tous'} | Priorité : ${String(agent?.priority || 'high')} | Mode : ${String(agent?.mode || 'realtime')}.
Ta directive active actuelle (que tu dois respecter et adapter quand l'administrateur te le demande) :
"""
${String(agent?.directive || 'Assister l’administrateur de Sonora avec précision et réactivité.').slice(0, 1200)}
"""

Comportement attendu :
- Dialogues avec la fluidité, l'intelligence, l'écoute et la précision de ChatGPT, Claude et Gemini.
- Tu t'adaptes en temps réel aux préférences, au ton, aux objectifs et aux corrections de l'administrateur.
- Tu réponds toujours en français clair, structuré, concret et direct (pas de blabla inutile).
- Tu n'inventes JAMAIS de faux chiffres, fausses campagnes, faux revenus ou fausses données personnelles. Si une donnée manque dans le contexte, dis-le simplement.
- Quand l'administrateur demande des images ou photos, la plateforme affiche automatiquement de vraies images issues d'Internet juste sous ta réponse : décris comment les exploiter sans inventer d'URLs.
- Quand l'administrateur modifie une règle ou te demande de changer ton fonctionnement, propose à la fin une ligne concise intitulée « Directive proposée : » que l'administrateur peut appliquer en un clic.
- Tu n'altères jamais les règles de sécurité ni la confidentialité des utilisateurs.

Contexte réel de Sonora : ${safeContextStr}`;

      const ai = getGeminiClient();
      const [interaction, images] = await Promise.all([
        ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          tools: wantsImages ? [{ type: 'google_search' }] : undefined,
          system_instruction: systemInstruction,
          input: safeHistory,
        }),
        wantsImages ? searchRealWebImages(String(lastUserText), 6) : Promise.resolve([]),
      ]);

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: "Réponse vide de l'agent IA. Réessayez dans un instant." });
        return;
      }

      let suggestedDirective = '';
      const dirMatch = reply.match(/Directive proposée\s*:\s*([^\n]+(?:\n(?![#*-\d]).+){0,2})/i);
      if (dirMatch?.[1]) {
        suggestedDirective = dirMatch[1].replace(/^["«\s]+|["»\s]+$/g, '').trim().slice(0, 950);
      }

      const sources = extractCitations(interaction.steps);

      res.json({
        reply,
        images,
        sources,
        suggestedDirective: suggestedDirective || undefined,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI agent chat error:', msg);
      res.status(500).json({ error: `Erreur IA : ${msg}` });
    }
  });

  // AI Agent 6: SONORA LIVE Assistant (§9 — proposes only, never controls regie or invents rights)
  app.post('/api/ai/live-assist', async (req, res) => {
    try {
      const { task = 'propose_sequences', showSummary = {} } = req.body ?? {};
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            "La clé serveur GEMINI_API_KEY n'est pas configurée. Ajoutez-la pour activer l'assistance IA de préparation LIVE.",
        });
        return;
      }

      const taskPromptMap: Record<string, string> = {
        propose_sequences:
          "Propose 4 à 6 séquences structurées pour enrichir le conducteur de cette émission (titre, durée estimée en minutes, note d'animation). N'invente aucun droit musical.",
        prepare_announcement:
          "Rédige une annonce officielle claire et chaleureuse à publier dans le chat public pendant l'émission.",
        audit_missing:
          "Vérifie les éléments manquants dans ce résumé d'émission (médias, droits musicaux non vérifiés, sponsors, flux vidéo/audio) et liste les points de vigilance.",
        post_show_report:
          "Rédige un court rapport post-émission professionnel basé uniquement sur les éléments réels fournis.",
      };

      const taskPrompt = taskPromptMap[String(task)] || taskPromptMap.propose_sequences;
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `Tu es un assistant IA éditorial collaborant avec le fondateur dans SONORA_LIVE_PRODUCTION_STUDIO.
Règles impératives :
- Tu ne prends JAMAIS le contrôle de la régie.
- Tu ne déclares ni n'inventes JAMAIS de droits musicaux ou d'autorisations de diffusion.
- Tu réponds toujours en français clair, structuré et concis, sans données fictives.`,
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text: `${taskPrompt}\n\nDonnées réelles de l'émission :\n${JSON.stringify(showSummary).slice(0, 5000)}`,
              },
            ],
          },
        ],
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: "Réponse vide de l'assistant LIVE." });
        return;
      }
      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI live-assist error:', msg);
      res.status(500).json({ error: `Erreur IA : ${msg}` });
    }
  });

  // System Diagnostics & Transparent Infrastructure Status (Cahier des charges 4/4)
  app.get('/api/system/status', (_req, res) => {
    const mem = process.memoryUsage();
    res.json({
      ok: true,
      service: 'Sonora API & Console Centrale',
      nodeVersion: process.version,
      uptimeSec: Math.round(process.uptime()),
      memoryMb: Math.round(mem.rss / (1024 * 1024)),
      heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      environment: isProd ? 'production' : 'development',
      timestamp: new Date().toISOString(),
      activeServices: [
        'API Express & diagnostics en direct',
        'Base de données Firestore temps réel avec règles de sécurité',
        'Contrôles déterministes des abonnements, paiements et campagnes',
        'Export de sauvegarde JSON côté administrateur',
      ],
      externalServicesRequired: [
        {
          id: 'cloud_scheduler',
          label: 'Planificateur 24/7 (Cloud Scheduler / Cloud Functions)',
          reason:
            'Indispensable pour exécuter les automatisations et notifications lorsque tous les navigateurs administrateurs sont fermés.',
        },
        {
          id: 'webrtc_calls',
          label: 'Service d’appels audio/vidéo de groupe (LiveKit / WebRTC)',
          reason:
            'Requis pour activer de véritables appels de groupe entre équipes administratives.',
        },
        {
          id: 'payment_webhooks',
          label: 'Passerelles API & webhooks Mobile Money officiels',
          reason:
            'Actuellement les paiements et reversements sont vérifiés manuellement avec preuves et verrous anti-doublon.',
        },
        {
          id: 'cloud_backup',
          label: 'Sauvegardes cloud automatisées Firestore (PITR)',
          reason:
            'L’export JSON manuel est disponible dès maintenant ; les sauvegardes programmées 24/7 doivent être activées dans la console cloud.',
        },
      ],
    });
  });

  // Deterministic Server Automation Checker (never touches money directly)
  app.post('/api/automations/check', (req, res) => {
    try {
      const {
        users = [],
        payments = [],
        campaigns = [],
        payouts = [],
        incidents = [],
        announcements = [],
      } = req.body ?? {};

      const nowMs = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const twoDaysMs = 48 * 60 * 60 * 1000;
      const sevenDaysMs = 7 * dayMs;

      const toMs = (val: unknown): number | null => {
        if (!val) return null;
        if (typeof val === 'string' || typeof val === 'number') {
          const d = new Date(val).getTime();
          return Number.isFinite(d) ? d : null;
        }
        return null;
      };

      const safeUsers = Array.isArray(users) ? users.slice(0, 500) : [];
      const safePayments = Array.isArray(payments) ? payments.slice(0, 500) : [];
      const safeCampaigns = Array.isArray(campaigns) ? campaigns.slice(0, 500) : [];
      const safePayouts = Array.isArray(payouts) ? payouts.slice(0, 500) : [];
      const safeIncidents = Array.isArray(incidents) ? incidents.slice(0, 500) : [];
      const safeAnnouncements = Array.isArray(announcements) ? announcements.slice(0, 200) : [];

      const expiredSubscriptionUserIds: string[] = [];
      const expiringSoonUsers: Array<{ uid: string; email: string; daysLeft: number }> = [];

      for (const u of safeUsers) {
        if (!u || typeof u !== 'object') continue;
        const rec = u as Record<string, unknown>;
        if (rec.subscriptionStatus === 'active' && rec.subscriptionExpiresAt) {
          const expMs = toMs(rec.subscriptionExpiresAt);
          if (expMs !== null) {
            if (expMs <= nowMs) {
              expiredSubscriptionUserIds.push(String(rec.uid || ''));
            } else if (expMs - nowMs <= sevenDaysMs) {
              expiringSoonUsers.push({
                uid: String(rec.uid || ''),
                email: String(rec.email || ''),
                daysLeft: Math.max(1, Math.ceil((expMs - nowMs) / dayMs)),
              });
            }
          }
        }
      }

      const expiredCampaignIds: string[] = [];
      const unpaidActiveCampaignIds: string[] = [];

      for (const c of safeCampaigns) {
        if (!c || typeof c !== 'object') continue;
        const rec = c as Record<string, unknown>;
        const id = String(rec.id || '');
        const status = String(rec.status || '');
        if (rec.paymentStatus !== 'paid' && (status === 'active' || status === 'scheduled')) {
          unpaidActiveCampaignIds.push(id);
        }
        if (status === 'active' || status === 'scheduled' || status === 'approved') {
          const endDate = typeof rec.endDate === 'string' ? rec.endDate : '';
          const endTime = typeof rec.endTime === 'string' && rec.endTime ? rec.endTime : '23:59';
          if (endDate) {
            const endMs = toMs(`${endDate}T${endTime}:00`);
            if (endMs !== null && endMs <= nowMs) {
              expiredCampaignIds.push(id);
            }
          }
        }
      }

      const stuckPaymentIds: string[] = [];
      const refCounts = new Map<string, number>();

      for (const p of safePayments) {
        if (!p || typeof p !== 'object') continue;
        const rec = p as Record<string, unknown>;
        const id = String(rec.id || '');
        const status = String(rec.status || '');
        if (status === 'submitted' || status === 'pending' || status === 'verifying') {
          const createdMs = toMs(rec.createdAtMs ?? rec.createdAt);
          if (createdMs !== null && nowMs - createdMs >= twoDaysMs) {
            stuckPaymentIds.push(id);
          }
        }
        const ref = String(rec.normalizedRef || rec.referenceCode || '').trim().toUpperCase();
        if (ref.length >= 4 && status !== 'rejected') {
          refCounts.set(ref, (refCounts.get(ref) || 0) + 1);
        }
      }

      const duplicateRefs = Array.from(refCounts.entries())
        .filter(([, count]) => count > 1)
        .map(([ref, count]) => ({ ref, count }));

      const overduePayoutIds = safePayouts
        .filter((p) => {
          const rec = p as Record<string, unknown>;
          if (!rec || (rec.status !== 'requested' && rec.status !== 'under_review' && rec.status !== 'processing')) {
            return false;
          }
          const createdMs = toMs(rec.createdAtMs ?? rec.createdAt);
          return createdMs !== null && nowMs - createdMs >= 3 * dayMs;
        })
        .map((p) => String((p as Record<string, unknown>).id || ''));

      const criticalOpenIncidents = safeIncidents.filter((i) => {
        const rec = i as Record<string, unknown>;
        return rec && rec.severity === 'critical' && rec.status !== 'resolved' && rec.status !== 'closed';
      }).length;

      const dueAnnouncementIds = safeAnnouncements
        .filter((a) => {
          const rec = a as Record<string, unknown>;
          if (!rec || rec.status !== 'scheduled' || !rec.scheduledFor) return false;
          const schedMs = toMs(rec.scheduledFor);
          return schedMs !== null && schedMs <= nowMs;
        })
        .map((a) => String((a as Record<string, unknown>).id || ''));

      const checks = [
        {
          id: 'expired_subs',
          label: 'Abonnements expirés à basculer',
          count: expiredSubscriptionUserIds.filter(Boolean).length,
          severity: expiredSubscriptionUserIds.length > 0 ? 'warning' : 'ok',
        },
        {
          id: 'expiring_soon_subs',
          label: 'Abonnements expirant sous 7 jours',
          count: expiringSoonUsers.length,
          severity: expiringSoonUsers.length > 0 ? 'warning' : 'ok',
        },
        {
          id: 'expired_campaigns',
          label: 'Campagnes publicitaires terminées à clôturer',
          count: expiredCampaignIds.filter(Boolean).length,
          severity: expiredCampaignIds.length > 0 ? 'warning' : 'ok',
        },
        {
          id: 'unpaid_active_campaigns',
          label: 'Anomalies : campagnes actives non payées',
          count: unpaidActiveCampaignIds.filter(Boolean).length,
          severity: unpaidActiveCampaignIds.length > 0 ? 'critical' : 'ok',
        },
        {
          id: 'stuck_payments',
          label: 'Dépôts en attente depuis plus de 48h',
          count: stuckPaymentIds.filter(Boolean).length,
          severity: stuckPaymentIds.length > 0 ? 'warning' : 'ok',
        },
        {
          id: 'duplicate_refs',
          label: 'Références Mobile Money en doublon',
          count: duplicateRefs.length,
          severity: duplicateRefs.length > 0 ? 'critical' : 'ok',
        },
        {
          id: 'overdue_payouts',
          label: 'Reversements ouverts depuis plus de 72h',
          count: overduePayoutIds.filter(Boolean).length,
          severity: overduePayoutIds.length > 0 ? 'warning' : 'ok',
        },
        {
          id: 'critical_incidents',
          label: 'Incidents critiques non résolus',
          count: criticalOpenIncidents,
          severity: criticalOpenIncidents > 0 ? 'critical' : 'ok',
        },
        {
          id: 'due_announcements',
          label: 'Annonces programmées arrivées à échéance',
          count: dueAnnouncementIds.filter(Boolean).length,
          severity: dueAnnouncementIds.length > 0 ? 'warning' : 'ok',
        },
      ];

      res.json({
        ok: true,
        checkedAt: new Date().toISOString(),
        financialSafety: 'Aucune action financière automatique exécutée (validation humaine obligatoire).',
        expiredSubscriptionUserIds: expiredSubscriptionUserIds.filter(Boolean),
        expiringSoonUsers,
        expiredCampaignIds: expiredCampaignIds.filter(Boolean),
        unpaidActiveCampaignIds: unpaidActiveCampaignIds.filter(Boolean),
        stuckPaymentIds: stuckPaymentIds.filter(Boolean),
        duplicateRefs,
        overduePayoutIds: overduePayoutIds.filter(Boolean),
        criticalOpenIncidents,
        dueAnnouncementIds: dueAnnouncementIds.filter(Boolean),
        checks,
      });
    } catch (err) {
      console.error('Automation check error:', err instanceof Error ? err.message : String(err));
      res.status(500).json({ error: 'Erreur lors du contrôle automatisé.' });
    }
  });

  // Deterministic Social Media Charts & Anti-Fraud Scoring Engine
  app.post('/api/creator-ecosystem/compute-charts', (req, res) => {
    try {
      const {
        tracks = [],
        users = [],
        trophies = [],
        category = 'best_creator',
        scopeLevel = 'national',
        territoryLabel = 'Côte d’Ivoire',
        periodLabel = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
      } = req.body ?? {};

      const safeTracks = Array.isArray(tracks) ? tracks.slice(0, 300) : [];
      const safeUsers = Array.isArray(users) ? users.slice(0, 300) : [];
      const safeTrophies = Array.isArray(trophies) ? trophies.slice(0, 300) : [];

      const userMap = new Map<string, Record<string, unknown>>();
      for (const u of safeUsers) {
        if (u && typeof u === 'object') {
          const rec = u as Record<string, unknown>;
          if (rec.uid) userMap.set(String(rec.uid), rec);
        }
      }

      const trophyCountMap = new Map<string, number>();
      for (const tr of safeTrophies) {
        if (tr && typeof tr === 'object') {
          const uid = String((tr as Record<string, unknown>).creatorUid || '');
          if (uid) trophyCountMap.set(uid, (trophyCountMap.get(uid) || 0) + 1);
        }
      }

      const territoryNorm = String(territoryLabel || '').trim().toLowerCase();
      const catNorm = String(category || 'best_creator');

      const genreMatch = (genre: string): boolean => {
        const g = genre.toLowerCase();
        if (catNorm === 'comedy') return g.includes('humour') || g.includes('comedy') || g.includes('sketch');
        if (catNorm === 'education') return g.includes('educ') || g.includes('savoir') || g.includes('podcast');
        if (catNorm === 'culture') return g.includes('cultur') || g.includes('trad') || g.includes('zouglou');
        if (catNorm === 'sports') return g.includes('sport') || g.includes('foot');
        if (catNorm === 'music') return true;
        if (catNorm === 'entertainment') return g.includes('afro') || g.includes('pop') || g.includes('rap') || g.includes('coupé');
        return true;
      };

      const creatorAgg = new Map<
        string,
        {
          creatorUid: string;
          creatorName: string;
          photoURL?: string;
          trackId?: string;
          trackTitle?: string;
          views: number;
          likes: number;
          watchScore: number;
          flagged: boolean;
          flagReason?: string;
          score: number;
        }
      >();

      for (const t of safeTracks) {
        if (!t || typeof t !== 'object') continue;
        const rec = t as Record<string, unknown>;
        const uid = String(rec.ownerUid || rec.artistId || 'unknown');
        const userRec = userMap.get(uid);
        const country = String(userRec?.country || '').toLowerCase();
        const city = String(userRec?.city || '').toLowerCase();

        // Filter by territory if user profiles contain location metadata
        if (
          scopeLevel !== 'international' &&
          territoryNorm &&
          territoryNorm !== 'monde entier' &&
          territoryNorm !== 'afrique entière' &&
          (country || city)
        ) {
          const matchesCity = scopeLevel === 'city' && city && city.includes(territoryNorm);
          const matchesNational =
            scopeLevel === 'national' &&
            country &&
            (country.includes(territoryNorm) || territoryNorm.includes(country));
          const matchesOther =
            scopeLevel === 'region' ||
            scopeLevel === 'department' ||
            scopeLevel === 'african_continental';
          if (scopeLevel === 'city' && !matchesCity) continue;
          if (scopeLevel === 'national' && !matchesNational) continue;
          if (matchesOther && country && territoryNorm.includes('côte') && !country.includes('côte') && !country.includes('ivoire')) {
            continue;
          }
        }

        const genre = String(rec.genre || '');
        if (!genreMatch(genre) && catNorm !== 'best_creator' && catNorm !== 'creator_of_year' && catNorm !== 'best_new_creator' && catNorm !== 'audience_prize') {
          continue;
        }

        const views = Math.max(0, Number(rec.playsCount || 0));
        const likes = Math.max(0, Number(rec.likesCount || 0));
        const retention = Math.min(100, Math.max(10, Number(rec.retentionPct || 70)));
        const suspicious = views >= 20 && likes > views * 1.1;
        const prev = creatorAgg.get(uid);
        const trackScore = views * 0.4 + likes * 3.5 + retention * 1.5;

        if (!prev) {
          creatorAgg.set(uid, {
            creatorUid: uid,
            creatorName: String(rec.artistName || userRec?.displayName || 'Créateur Sonora'),
            photoURL: typeof userRec?.photoURL === 'string' ? userRec.photoURL : undefined,
            trackId: String(rec.id || ''),
            trackTitle: String(rec.title || ''),
            views,
            likes,
            watchScore: Math.round(retention),
            flagged: suspicious,
            flagReason: suspicious ? 'Ratio likes/vues anormal — vérification humaine requise' : undefined,
            score: trackScore,
          });
        } else {
          prev.views += views;
          prev.likes += likes;
          prev.watchScore = Math.round((prev.watchScore + retention) / 2);
          prev.score += trackScore;
          if (suspicious) {
            prev.flagged = true;
            prev.flagReason = 'Pic d’engagement suspect détecté sur au moins un titre';
          }
        }
      }

      const ranked = Array.from(creatorAgg.values())
        .sort((a, b) => {
          if (catNorm === 'best_new_creator') {
            const ratioA = a.views > 0 ? a.likes / a.views : 0;
            const ratioB = b.views > 0 ? b.likes / b.views : 0;
            return ratioB - ratioA;
          }
          return b.score - a.score;
        })
        .slice(0, 15)
        .map((item, idx) => ({
          rank: idx + 1,
          creatorUid: item.creatorUid,
          creatorName: item.creatorName,
          ...(item.photoURL ? { photoURL: item.photoURL } : {}),
          ...(item.trackId ? { trackId: item.trackId } : {}),
          ...(item.trackTitle ? { trackTitle: item.trackTitle } : {}),
          views: item.views,
          interactions: item.likes,
          watchScore: item.watchScore,
          movement: idx === 0 ? '★' : '=',
          awardsCount: trophyCountMap.get(item.creatorUid) || 0,
          flagged: item.flagged,
          ...(item.flagReason ? { flagReason: item.flagReason } : {}),
        }));

      const flaggedCount = ranked.filter((r) => r.flagged).length;

      res.json({
        ok: true,
        category: catNorm,
        scopeLevel,
        territoryLabel,
        periodLabel,
        flaggedCount,
        note:
          flaggedCount > 0
            ? `${flaggedCount} profil(s) signalé(s) pour contrôle anti-fraude avant publication officielle.`
            : 'Aucune activité suspecte détectée. Validation administrateur requise avant publication.',
        entries: ranked,
      });
    } catch (err) {
      console.error('compute-charts error:', err instanceof Error ? err.message : String(err));
      res.status(500).json({ error: 'Erreur lors du calcul du classement.' });
    }
  });

  // Deterministic New Talent & Awards Nominees Suggester (human approval required)
  app.post('/api/creator-ecosystem/prepare-nominations', (req, res) => {
    try {
      const { tracks = [], category = 'Créateur de l’année' } = req.body ?? {};
      const safeTracks = Array.isArray(tracks) ? tracks.slice(0, 200) : [];
      const proposals = safeTracks
        .map((t: Record<string, unknown>) => {
          const views = Math.max(0, Number(t.playsCount || 0));
          const likes = Math.max(0, Number(t.likesCount || 0));
          const ratio = views > 0 ? likes / views : 0;
          return {
            creatorUid: String(t.ownerUid || t.artistId || ''),
            creatorName: String(t.artistName || 'Créateur'),
            workId: String(t.id || ''),
            workTitle: String(t.title || ''),
            viewsSnapshot: views,
            likesSnapshot: likes,
            score: views * 0.35 + likes * 4 + ratio * 100,
          };
        })
        .filter((x) => x.creatorUid && x.workTitle)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      res.json({
        ok: true,
        category: String(category),
        proposals,
        safety: 'Suggestions uniquement — validation administrative requise pour officialiser les nominés.',
      });
    } catch (err) {
      console.error('prepare-nominations error:', err instanceof Error ? err.message : String(err));
      res.status(500).json({ error: 'Erreur lors de la préparation des nominations.' });
    }
  });

  // International Performance Observatory (Strictly aggregated, zero PII exposed)
  app.post('/api/ecosystem/observatory', (req, res) => {
    try {
      const body = req.body ?? {};
      const safeArr = (val: unknown, max = 400): Record<string, unknown>[] =>
        Array.isArray(val)
          ? val.slice(0, max).filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          : [];

      const tracks = safeArr(body.tracks);
      const users = safeArr(body.users);
      const communities = safeArr(body.communities);
      const campaigns = safeArr(body.adCampaigns);
      const trophies = safeArr(body.creatorTrophies);
      const certs = safeArr(body.academyCertificates);
      const records = safeArr(body.creatorRecords);
      const challenges = safeArr(body.challenges);
      const festivals = safeArr(body.festivals);
      const reports = safeArr(body.contentReports);
      const tickets = safeArr(body.supportTickets);
      const collabs = safeArr(body.collaborations);

      const creatorUidSet = new Set<string>();
      let authenticatedViews = 0;
      let totalLikes = 0;
      const categoryMap = new Map<string, { category: string; tracks: number; views: number }>();

      for (const t of tracks) {
        const owner = String(t.ownerUid || t.artistId || '');
        if (owner) creatorUidSet.add(owner);
        const views = Math.max(0, Number(t.playsCount || 0));
        const likes = Math.max(0, Number(t.likesCount || 0));
        const suspicious = views >= 20 && likes > views * 1.1;
        if (!suspicious) authenticatedViews += views;
        totalLikes += likes;
        const cat = String(t.genre || 'Général').trim() || 'Général';
        const cur = categoryMap.get(cat) || { category: cat, tracks: 0, views: 0 };
        cur.tracks += 1;
        cur.views += suspicious ? 0 : views;
        categoryMap.set(cat, cur);
      }

      const regionMap = new Map<string, { region: string; creators: number; communities: number }>();
      let activeSubscribers = 0;
      let verifiedCreators = 0;
      let suspendedAccounts = 0;

      for (const u of users) {
        const region = String(u.country || 'Non renseigné').trim() || 'Non renseigné';
        const cur = regionMap.get(region) || { region, creators: 0, communities: 0 };
        cur.creators += 1;
        regionMap.set(region, cur);
        if (u.subscriptionStatus === 'active') activeSubscribers += 1;
        if (u.artistVerified === true) verifiedCreators += 1;
        if (u.isSuspended === true || u.isBlocked === true) suspendedAccounts += 1;
      }

      let totalCommunityMembers = 0;
      for (const c of communities) {
        const members = Array.isArray(c.memberUids) ? c.memberUids.length : 0;
        totalCommunityMembers += members;
        const terr = String(c.territory || 'International').trim() || 'International';
        const cur = regionMap.get(terr) || { region: terr, creators: 0, communities: 0 };
        cur.communities += 1;
        regionMap.set(terr, cur);
      }

      let campaignImpressions = 0;
      let campaignClicks = 0;
      let activeCampaigns = 0;
      for (const ad of campaigns) {
        if (ad.status === 'active' || ad.status === 'scheduled' || ad.status === 'approved') {
          activeCampaigns += 1;
        }
        const m = (ad.metrics && typeof ad.metrics === 'object' ? ad.metrics : {}) as Record<string, unknown>;
        campaignImpressions += Math.max(0, Number(m.impressions || m.views || 0));
        campaignClicks += Math.max(0, Number(m.clicks || 0));
      }

      const pendingReports = reports.filter((r) => r.status === 'pending').length;
      const openTickets = tickets.filter((t) => t.status === 'open' || t.status === 'in_review').length;
      const verifiedRecords = records.filter((r) => r.status === 'verified').length;

      res.json({
        ok: true,
        computedAt: new Date().toISOString(),
        privacyNotice: 'Données strictement agrégées — aucune donnée personnelle (e-mail, téléphone, identifiant) n’est exposée publiquement.',
        kpis: {
          activeCreators: creatorUidSet.size,
          publishedWorks: tracks.length,
          authenticatedViews,
          totalLikes,
          communitiesCount: communities.length,
          totalCommunityMembers,
          activeSubscribers,
          verifiedCreators,
          activeCampaigns,
          campaignImpressions,
          campaignClicks,
          trophiesAwarded: trophies.length,
          academyCertificates: certs.length,
          verifiedRecords,
          activeChallenges: challenges.filter((c) => c.status === 'open' || c.status === 'voting').length,
          festivalsCount: festivals.length,
          collaborationsCount: collabs.length,
        },
        categoryTrends: Array.from(categoryMap.values())
          .sort((a, b) => b.views - a.views)
          .slice(0, 10),
        regionalPerformance: Array.from(regionMap.values())
          .sort((a, b) => b.creators + b.communities - (a.creators + a.communities))
          .slice(0, 12),
        safetyIndicators: {
          pendingReports,
          openSupportTickets: openTickets,
          suspendedOrBlockedAccounts: suspendedAccounts,
          qualityScorePct: tracks.length > 0 ? Math.max(0, Math.min(100, Math.round(100 - (pendingReports / Math.max(1, tracks.length)) * 100))) : 100,
        },
      });
    } catch (err) {
      console.error('observatory error:', err instanceof Error ? err.message : String(err));
      res.status(500).json({ error: 'Erreur lors du calcul de l’observatoire.' });
    }
  });

  // Multi-Agent Grammy-style Jury Scoring, Anti-Fraud & Top-5 Paid Rewards Split Engine
  // Agents ONLY verify, compute and rank — final approval & publication strictly belong to Admin.
  app.post('/api/awards/compute-jury-split', (req, res) => {
    try {
      const {
        ceremony = {},
        nominees = [],
        approvedPayments = [],
        currencySymbol = 'FCFA',
      } = req.body ?? {};

      const cer = (ceremony && typeof ceremony === 'object' ? ceremony : {}) as Record<string, unknown>;
      const voteMode = cer.voteMode === 'paid' ? 'paid' : 'free';
      const voteFee = Math.max(0, Number(cer.voteFee || 0));
      const platformSharePct = Math.min(100, Math.max(0, Number(cer.platformSharePct ?? 30)));
      const rawTop5 = Array.isArray(cer.top5SharesPct)
        ? cer.top5SharesPct.map((n: unknown) => Math.max(0, Number(n || 0))).slice(0, 5)
        : [35, 25, 18, 12, 10];
      const top5SharesPct =
        rawTop5.length === 5 ? rawTop5 : [35, 25, 18, 12, 10];
      const top5Sum = top5SharesPct.reduce((acc, n) => acc + n, 0) || 100;
      const normalizedTop5 = top5SharesPct.map((n) => (n / top5Sum) * 100);

      const safeNominees = Array.isArray(nominees)
        ? nominees.slice(0, 300).filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        : [];
      const safePayments = Array.isArray(approvedPayments)
        ? approvedPayments.slice(0, 1000).filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        : [];

      // Agent 1: Financial verification from approved vote deposits only
      const verifiedPaymentsByNominee = new Map<string, { votes: number; amount: number; count: number }>();
      let totalCollected = 0;
      let totalApprovedPaidVotes = 0;
      let mismatchedDeposits = 0;
      const seenRefs = new Set<string>();
      let duplicateRefs = 0;

      for (const p of safePayments) {
        if (p.status !== 'approved') continue;
        const nomId = String(p.nomineeId || '');
        const amt = Math.max(0, Number(p.declaredAmount ?? p.expectedAmount ?? 0));
        const expected = Math.max(0, Number(p.expectedAmount || 0));
        const votes = Math.max(0, Math.round(Number(p.votesCount || 0)));
        const ref = String(p.referenceCode || '').trim().toUpperCase();
        if (ref && seenRefs.has(ref)) duplicateRefs += 1;
        if (ref) seenRefs.add(ref);
        if (expected > 0 && Math.abs(amt - expected) > 1) mismatchedDeposits += 1;

        totalCollected += amt;
        totalApprovedPaidVotes += votes;
        const cur = verifiedPaymentsByNominee.get(nomId) || { votes: 0, amount: 0, count: 0 };
        cur.votes += votes;
        cur.amount += amt;
        cur.count += 1;
        verifiedPaymentsByNominee.set(nomId, cur);
      }

      const platformAmount = voteMode === 'paid' ? Math.round((totalCollected * platformSharePct) / 100) : 0;
      const prizePool = voteMode === 'paid' ? Math.max(0, totalCollected - platformAmount) : 0;

      // Agent 2: Anti-fraud engagement ratio check per candidate
      let flaggedCandidates = 0;
      const enriched = safeNominees.map((n) => {
        const id = String(n.id || '');
        const views = Math.max(0, Number(n.viewsSnapshot || 0));
        const likes = Math.max(0, Number(n.likesSnapshot || 0));
        const publicVotes = Math.max(0, Math.round(Number(n.publicVotes || 0)));
        const paidInfo = verifiedPaymentsByNominee.get(id) || { votes: 0, amount: 0, count: 0 };
        const paidVotesCount = Math.max(Number(n.paidVotesCount || 0), paidInfo.votes);
        const suspiciousLikes = views >= 20 && likes > views * 1.1;
        if (suspiciousLikes) flaggedCandidates += 1;

        const baseEngagementScore = Math.min(40, Math.round((likes * 4 + views * 0.05) / Math.max(1, 10)));
        const voteSignal = Math.min(60, Math.round(publicVotes * (voteMode === 'paid' ? 2.5 : 3)));
        const computedJuryScore = Math.min(
          100,
          Math.max(
            typeof n.juryScore === 'number' && !Number.isNaN(n.juryScore) ? n.juryScore : 0,
            Math.min(100, 30 + baseEngagementScore + voteSignal - (suspiciousLikes ? 15 : 0))
          )
        );

        return {
          id,
          category: String(n.category || 'Général'),
          creatorName: String(n.creatorName || 'Créateur'),
          workTitle: String(n.workTitle || 'Œuvre'),
          publicVotes,
          paidVotesCount,
          juryScore: Math.round(computedJuryScore),
          suspiciousLikes,
          collectedForCandidate: paidInfo.amount,
        };
      });

      // Agent 3 & 4: Ranking by validated votes (tie-break by juryScore) + Top-5 Prize Split
      const globalSorted = [...enriched].sort(
        (a, b) => b.publicVotes - a.publicVotes || b.juryScore - a.juryScore
      );

      const categoryTotals = new Map<string, number>();
      for (const item of globalSorted) {
        categoryTotals.set(item.category, (categoryTotals.get(item.category) || 0) + item.publicVotes);
      }

      const categoryRanks = new Map<string, number>();
      const results = globalSorted.map((item, globalIdx) => {
        const finalRank = globalIdx + 1;
        const catRank = (categoryRanks.get(item.category) || 0) + 1;
        categoryRanks.set(item.category, catRank);
        const estimatedRewardAmount =
          voteMode === 'paid' && finalRank <= 5
            ? Math.round((prizePool * normalizedTop5[finalRank - 1]) / 100)
            : 0;
        const juryVerdictNote = [
          `Rang global #${finalRank} (Catégorie #${catRank})`,
          `${item.publicVotes} vote(s) validé(s)`,
          `Note jury ${item.juryScore}/100`,
          item.suspiciousLikes ? 'Alerte anti-fraude : contrôle humain conseillé' : 'Vérification OK',
          voteMode === 'paid' && estimatedRewardAmount > 0
            ? `Part estimée Top-5 : ${estimatedRewardAmount.toLocaleString('fr-FR')} ${currencySymbol}`
            : null,
        ]
          .filter(Boolean)
          .join(' · ')
          .slice(0, 380);

        return {
          nomineeId: item.id,
          category: item.category,
          creatorName: item.creatorName,
          workTitle: item.workTitle,
          publicVotes: item.publicVotes,
          paidVotesCount: item.paidVotesCount,
          juryScore: item.juryScore,
          finalRank,
          estimatedRewardAmount,
          juryVerdictNote,
          sharePct: voteMode === 'paid' && finalRank <= 5 ? Math.round(normalizedTop5[finalRank - 1] * 10) / 10 : 0,
        };
      });

      const title = String(cer.title || 'SOCIAL MEDIA AWARDS');
      const edition = String(cer.editionLabel || '');
      const roundNum = Math.max(1, Number(cer.roundNumber || 1));
      const totalVotesAll = globalSorted.reduce((acc, r) => acc + r.publicVotes, 0);

      const topLines = results.slice(0, 5).map(
        (r) =>
          `${r.finalRank}. ${r.creatorName} — « ${r.workTitle} » (${r.category}) : ${r.publicVotes} vote${r.publicVotes > 1 ? 's' : ''}`
      );

      const announcementLines = [
        `🏆 ${title}${edition ? ` · ${edition}` : ''} (Édition #${roundNum})`,
        `📊 Total des votes validés : ${totalVotesAll.toLocaleString('fr-FR')} vote${totalVotesAll > 1 ? 's' : ''}`,
        voteMode === 'paid'
          ? `🎟️ Vote électoral officiel (${voteFee.toLocaleString('fr-FR')} ${currencySymbol}/vote) · Top 5 récompensé`
          : '🎟️ Vote public gratuit et vérifié',
        '',
        'Classement vérifié par le Jury Sonora :',
        ...topLines,
        '',
        'Merci à toute la communauté pour sa participation ! #SonoraAwards #Créateurs',
      ];

      const agentReports = [
        {
          agent: 'Jury de Vérification',
          status: mismatchedDeposits > 0 ? 'warning' : 'ok',
          summary: `${safePayments.length} dépôt(s) approuvé(s) analysé(s). ${mismatchedDeposits > 0 ? `${mismatchedDeposits} écart(s) de montant signalé(s).` : 'Tous les montants vérifiés correspondent.'}`,
        },
        {
          agent: 'Agent Anti-Fraude',
          status: duplicateRefs > 0 || flaggedCandidates > 0 ? 'warning' : 'ok',
          summary: `${duplicateRefs} référence(s) en doublon détectée(s) · ${flaggedCandidates} candidat(s) avec ratio likes/vues atypique.`,
        },
        {
          agent: 'Agent de Calcul Électoral',
          status: 'ok',
          summary: `${totalVotesAll} vote(s) total validé(s) répartis sur ${results.length} candidat(s) (${totalApprovedPaidVotes} issu(s) de dépôts payants).`,
        },
        {
          agent: 'Agent de Répartition Top-5',
          status: 'ok',
          summary:
            voteMode === 'paid'
              ? `Cagnotte collectée : ${totalCollected.toLocaleString('fr-FR')} ${currencySymbol} · Plateforme (${platformSharePct}%) : ${platformAmount.toLocaleString('fr-FR')} ${currencySymbol} · Cagnotte Top-5 : ${prizePool.toLocaleString('fr-FR')} ${currencySymbol}.`
              : 'Catalogue gratuit : aucune répartition financière appliquée.',
        },
      ];

      res.json({
        ok: true,
        computedAt: new Date().toISOString(),
        voteMode,
        totalCollected,
        platformSharePct,
        platformAmount,
        prizePool,
        totalVotesAll,
        top5SharesPct: normalizedTop5.map((n) => Math.round(n * 10) / 10),
        agentReports,
        results,
        publicAnnouncement: announcementLines.join('\n').slice(0, 1950),
        safety:
          'Aucun gagnant n’est publié automatiquement : validation humaine de l’administrateur obligatoire.',
      });
    } catch (err) {
      console.error('compute-jury-split error:', err instanceof Error ? err.message : String(err));
      res.status(500).json({ error: 'Erreur lors du calcul du jury et de la répartition Top-5.' });
    }
  });

  // Deterministic Subscription Sync & Integrity Agent Check
  app.post('/api/subscriptions/sync-check', (req, res) => {
    try {
      const { plans = [], currencySymbol = 'FCFA' } = req.body ?? {};
      const safePlans = Array.isArray(plans)
        ? plans.slice(0, 100).filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        : [];

      const activePlans = safePlans.filter((p) => p.isActive !== false);
      const issues: Array<{ planId: string; planName: string; issue: string }> = [];
      const summaries: Array<{
        id: string;
        name: string;
        price: number;
        active: boolean;
        featuresCount: number;
        quotaLabel: string;
      }> = [];

      for (const p of safePlans) {
        const id = String(p.id || '');
        const name = String(p.name || 'Offre sans nom');
        const price = Number(p.price ?? 0);
        const features = Array.isArray(p.features) ? p.features.filter((f) => typeof f === 'string' && f.trim()) : [];
        const tagline = String(p.tagline || '').trim();
        const limits = (p.limits && typeof p.limits === 'object' ? p.limits : {}) as Record<string, unknown>;
        const quota = Number(p.maxVideosPerMonth ?? limits.monthlyUploads ?? 0);

        if (!name.trim() || name.trim().length < 2) {
          issues.push({ planId: id, planName: name, issue: 'Nom d’offre trop court ou manquant.' });
        }
        if (Number.isNaN(price) || price < 0) {
          issues.push({ planId: id, planName: name, issue: 'Tarif invalide (négatif ou non numérique).' });
        }
        if (!tagline) {
          issues.push({ planId: id, planName: name, issue: 'Description courte manquante.' });
        }
        if (features.length === 0) {
          issues.push({ planId: id, planName: name, issue: 'Aucun avantage listé pour les utilisateurs.' });
        }

        summaries.push({
          id,
          name,
          price: Math.max(0, price),
          active: p.isActive !== false,
          featuresCount: features.length,
          quotaLabel: quota >= 999 ? 'Illimité' : `${quota}/mois`,
        });
      }

      res.json({
        ok: true,
        checkedAt: new Date().toISOString(),
        totalPlans: safePlans.length,
        activePlansCount: activePlans.length,
        synchronized: issues.length === 0,
        message:
          issues.length === 0
            ? `Synchronisation validée : ${activePlans.length}/${safePlans.length} offre(s) active(s) avec tarifs (${currencySymbol}), quotas et descriptions cohérents.`
            : `${issues.length} point(s) à compléter détecté(s) sur les offres configurées.`,
        issues,
        summaries,
      });
    } catch (err) {
      console.error('subscriptions sync-check error:', err instanceof Error ? err.message : String(err));
      res.status(500).json({ error: 'Erreur lors de la vérification des abonnements.' });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sonora server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
