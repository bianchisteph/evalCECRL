# EvalCECRL — Suivi des Compétences CECRL

> **Application hors-ligne d'évaluation et de suivi des compétences en langues (anglais) pour le Lycée Professionnel.**  
> *100% Locale, Conforme RGPD par conception (Privacy by Design), Sans serveur (Zéro Coût).*

---

## 📖 Présentation

**EvalCECRL** est un outil conçu pour les enseignants de langues vivantes (en particulier en Lycée Professionnel) pour suivre l'acquisition des compétences du **Cadre européen commun de référence pour les langues (CECRL)**. 

L'application permet d'évaluer les élèves sur les 5 activités langagières (Écouter, Lire, S'exprimer en continu, Converser, Écrire) à travers les différents niveaux (de A1 à B2) tout au long de leur cursus de 3 ans (Seconde, Première, Terminale).

```
[Auto-Évaluation] ➔ [Éval 1] ➔ [Éval 2] ➔ [Éval 3] ➔ [Éval 4] ➔ [Éval 5] ➔ [Éval 6]
 (Rentrée 2de)       (Janv. 2de)   (Juin 2de)   (Janv. 1re)   (Juin 1re)   (Janv. Term)  (Juin Term)
```

---

## 💡 Philosophie de Conception

*   **Respect absolu du RGPD ("Privacy by Design")** : Aucune donnée nominative (nom, prénom) des élèves n'est stockée de manière persistante sur la machine ou sur un serveur. Les élèves sont identifiés par un ID anonyme aléatoire (`STU-xxxxxxxx`). Les correspondances avec l'identité réelle s'effectuent par le chargement d'un fichier CSV **uniquement conservé en mémoire vive (RAM)** durant la session de travail de l'enseignant.
*   **Fonctionnement Hors-Ligne (Offline-First / PWA)** : L'application fonctionne intégralement sans connexion Internet. Elle peut être installée comme une application native sur PC, tablette ou smartphone (grâce aux Service Workers et au manifeste PWA).
*   **Chiffrement de bout en bout local** : Les exports de sauvegarde sont chiffrés sur le poste de l'enseignant via l'API standard *Web Crypto* (AES-256-GCM + PBKDF2) en utilisant un mot de passe maître choisi par l'enseignant.
*   **Mode élève sécurisé** : Permet aux élèves de réaliser des auto-évaluations en classe sans pouvoir accéder aux données des autres élèves, via un système de codes d'accès éphémères générés à la volée en RAM.

---

## 🛠️ Pile Technologique

*   **Frontend** : [React 19](https://react.dev/)
*   **Outil de build** : [Vite 6](https://vite.dev/)
*   **Stylisation** : [Tailwind CSS v4](https://tailwindcss.com/)
*   **Base de Données locale** : [Dexie.js](https://dexie.org/) (surcouche IndexedDB)
*   **Graphiques** : [Chart.js](https://www.chartjs.org/) & [React-Chartjs-2](https://react-chartjs-2.js.org/)
*   **Gestion CSV** : [PapaParse](https://www.papaparse.com/)
*   **Icônes** : [Lucide React](https://lucide.dev/)

---

## 🚀 Installation & Développement

### Prérequis

*   [Node.js](https://nodejs.org/) (version 18 ou supérieure recommandée)
*   Un navigateur web récent supportant IndexedDB et la Web Crypto API.

### Lancement en local

1.  **Cloner le projet** ou télécharger les fichiers sources.
2.  **Installer les dépendances** :
    ```bash
    npm install
    ```
3.  **Lancer le serveur de développement** :
    ```bash
    npm run dev
    ```
    L'application est accessible à l'adresse locale fournie par Vite (généralement `http://localhost:5173`).

### Production

Pour générer l'application optimisée pour la production (fichiers HTML/JS/CSS statiques et PWA) :
```bash
npm run build
```
Les fichiers générés se trouvent dans le dossier `/dist` et peuvent être hébergés gratuitement sur n'importe quel hébergeur statique (GitHub Pages, GitLab Pages, Netlify, Vercel) ou simplement lancés localement en réseau fermé.

---

## 📁 Structure du Projet

L'arborescence des fichiers sources se présente ainsi :

```
EvalCECRL/
├── docs/                      # Documentation technique et utilisateur détaillée
│   ├── architecture.md        # Fonctionnement global et flux de données
│   ├── database_schema.md     # Schéma de la base IndexedDB locale
│   ├── security_gdpr.md       # Détails de l'implémentation sécurité & RGPD
│   └── user_guide.md          # Guide d'utilisation pour l'enseignant
├── public/                    # Fichiers statiques et icônes PWA
├── src/
│   ├── components/            # Composants React réutilisables
│   │   ├── common/            # Modales, sélecteurs génériques
│   │   ├── dashboard/         # Graphiques Radar et courbes de progression
│   │   ├── evaluation/        # Grille de saisie en masse des compétences
│   │   └── layout/            # En-tête, barre de navigation, structure globale
│   ├── contexts/              # Contextes d'état globaux React
│   │   ├── CsvMappingContext.jsx   # Gestion de la correspondance RAM élève ↔ ID
│   │   ├── StudentModeContext.jsx  # Sécurité et accès temporaire du mode élève
│   │   ├── ThemeContext.jsx        # Thème sombre/clair
│   │   └── ToastContext.jsx        # Système de notifications à l'écran
│   ├── db/
│   │   └── database.js        # Configuration Dexie.js et requêtes CRUD
│   ├── lib/                   # Fonctions utilitaires autonomes
│   │   ├── constants.js       # Grilles CECRL, compétences, calendrier
│   │   ├── crypto.js          # Outils de chiffrement et hashage (Web Crypto)
│   │   ├── csvParser.js       # Parseur de fichiers CSV de correspondance
│   │   └── utils.js           # Formatage de dates, debouncing, mini clsx
│   ├── pages/                 # Vues principales de l'application
│   │   ├── ClassesPage.jsx    # Gestion des classes et des inscriptions
│   │   ├── DataPage.jsx       # Import / Export / Chiffrement des sauvegardes
│   │   ├── EvaluationPage.jsx # Sélection et saisie des évaluations
│   │   ├── HomePage.jsx       # Tableau de bord global de la classe
│   │   ├── StudentModePage.jsx# Interface sécurisée d'auto-évaluation élève
│   │   └── StudentPage.jsx    # Profil détaillé d'un élève (radar et progression)
│   ├── App.jsx                # Configuration du routage et des providers
│   ├── index.css              # Feuille de style Tailwind CSS globale
│   └── main.jsx               # Point d'entrée de l'application React
├── index.html                 # Point d'entrée HTML5
├── package.json               # Dépendances et scripts de build
├── vite.config.js             # Configuration Vite et configuration PWA
└── wiki/                      # Wiki / Documentation additionnelle
```

---

## 📚 Documentation Détaillée

Pour aller plus loin, consultez les documents suivants dans le dossier `docs/` :

*   Architecture et Flux de données : **[architecture.md](file:///c:/Source2/EvalCECRL/docs/architecture.md)**
*   Conformité RGPD et Sécurité : **[security_gdpr.md](file:///c:/Source2/EvalCECRL/docs/security_gdpr.md)**
*   Schéma et Organisation de la Base de Données : **[database_schema.md](file:///c:/Source2/EvalCECRL/docs/database_schema.md)**
*   Guide de l'utilisateur (Enseignant) : **[user_guide.md](file:///c:/Source2/EvalCECRL/docs/user_guide.md)**
