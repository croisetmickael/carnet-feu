# Carnet Feu

Carnet personnel et **local** des expositions du sapeur-pompier (PWA, sans serveur, sans dépendance).

- `/` page de présentation · `/app/` le carnet (installable, hors ligne)
- Données : navigateur de l'appareil uniquement, chiffrées AES-256 si un code est défini.
- Aucune étape de build : le dossier est servi tel quel.

## Tester
`python3 -m http.server 8000` puis http://127.0.0.1:8000

## Héberger
- **Vercel** : importer le dépôt GitHub, Framework « Other », aucun réglage (ou `vercel --prod`).
- **GitHub Pages** : Settings → Pages → branche `main`, dossier `/ (root)`.
- À chaque déploiement de l'app, incrémenter `V` dans `app/sw.js`.

Application indépendante, non officielle ; ne remplace pas le relevé réglementaire du service.
