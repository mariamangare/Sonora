# Sonora — Plateforme Musicale Sociale & Réseau Artiste

Sonora est une application web progressive (PWA) full-stack construite avec **React 19**, **Vite**, **Tailwind CSS v4**, **Express** et **Firebase (Auth & Firestore)**, accompagnée d'agents IA côté serveur (**Gemini API**).

## Fonctionnalités principales

- **Écoute & Publication libre** : lecteur audio persistant (support fichiers MP3/WAV/M4A locaux et synthé Web Audio de secours), paroles synchronisées, playlists, likes, suivi d'artistes.
- **Comptes indépendants** : inscription / connexion par e-mail & mot de passe avec vérification d'e-mail, réinitialisation de mot de passe et connexion Google.
- **Vérification Artiste (style Spotify for Artists)** : formulaire en 3 étapes examiné dans l'espace administrateur pour attribuer le badge vérifié.
- **Classements IA & Agents 24h/24** : classements musicaux façon Top Hits avec annonces vocales, plus agents opérationnels (supervision, modération, sponsors, styles futurs, support).
- **Espace Administrateur illimité & Co-Admins** : ajout de co-administrateurs par adresse e-mail, gestion de 15+ offres & boosts avec activation automatique des limites, catalogues manuels, **catalogue Sponsors/Publicités**, **vidéos promotionnelles**, **styles musicaux & futurs styles**, **personnalisation du logo**, **Studio Canvas**, et **messagerie directe avec tous les utilisateurs**.

## Installation locale / Hors Google AI Studio

```bash
npm install
cp .env.example .env
# Renseignez GEMINI_API_KEY dans .env pour activer les agents IA côté serveur
npm run dev
```

L'application est servie sur `http://localhost:3000`.

## Build & Déploiement production (GitHub, Cloud Run, Railway, Render, VPS)

```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

Un `Dockerfile` et un workflow GitHub Actions (`.github/workflows/ci.yml`) sont inclus pour faciliter l'intégration continue et le déploiement conteneurisé.

### Firebase
1. Déployez `firestore.rules` sur votre projet Firebase.
2. Activez les méthodes **Email/Password** et **Google** dans *Firebase Authentication → Sign-in method*.
3. Ajoutez votre domaine de production dans *Authentication → Settings → Authorized domains*.
