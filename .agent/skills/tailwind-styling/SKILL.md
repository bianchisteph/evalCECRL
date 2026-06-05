---
name: tailwind-styling
description: Directives et standards de design pour l'intégration de Tailwind CSS v4 dans EvalCECRL.
license: MIT
compatibility: Tailwind CSS v4, React 19
metadata:
  author: Antigravity
  version: 1.0
---

# Skill : Tailwind CSS v4 Styling & UX Excellence

Cette compétence doit être chargée pour toute modification de style visuel, de mise en page, d'animations, de thèmes ou de structure responsive.

---

## Instructions

1. **Intégration Tailwind v4** :
   - Écrire des classes utilitaires claires et ordonnées (ex: mise en page -> espacements -> couleurs/effets -> états interactifs).
   - Utiliser les variables CSS déclarées dans [index.css](file:///c:/Source2/EvalCECRL/src/index.css) (par ex: les variables HSL pour les palettes dynamiques).

2. **Responsive Design** :
   - Concevoir en priorité "Mobile / Tablet" puis étendre aux grands écrans à l'aide des modificateurs de breakpoints (`md:`, `lg:`).
   - Les cibles de touch (boutons, cases de grilles) doivent mesurer au moins 44px x 44px pour être utilisables facilement sur tablette.

3. **Expérience Utilisateur (UX) Dynamique** :
   - Ajouter systématiquement des micro-animations et transitions douces pour les actions clés (hover sur un bouton, focus sur un champ, apparition d'une modale).
   - Exemple : `transition-all duration-200 ease-in-out hover:scale-[1.02] active:scale-[0.98]`.

4. **Mode Sombre** :
   - Utiliser le modificateur de classe `dark:` pour assurer une transition harmonieuse dans les environnements à faible luminosité.

---

## Contraintes

- **Pas d'attribut `style={...}` statique** : Préférer systématiquement les classes Tailwind. Les styles inline sont réservés exclusivement aux valeurs calculées dynamiquement (comme les barres de progression ou les positions de curseurs dynamiques).
- **Couleurs Premium** : Éviter les couleurs brutes et saturées (comme `bg-red-500` pur sans nuance). Utiliser les tons raffinés fournis par Tailwind (ex: `indigo`, `slate`, `emerald`) pour préserver l'esthétique générale de l'application.
- **Pas de Placeholders basiques** : Si une illustration ou un état vide est requis, utiliser des icônes SVG propres de `lucide-react` et des mises en page élégantes à la place de stubs textuels.

---

## Exemples d'Usage

- **Bouton Premium Réactif** :
  ```jsx
  <button className="px-4 py-2 text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all duration-150 transform active:scale-95">
    Enregistrer
  </button>
  ```
- **Carte en Glassmorphism** :
  ```jsx
  <div className="bg-slate-900/40 backdrop-blur-md border border-slate-700/50 rounded-xl p-6 shadow-xl">
    {/* Contenu */}
  </div>
  ```
