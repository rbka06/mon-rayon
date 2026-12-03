# Mon Rayon

Comparateur personnel de prix en supermarché.
Mes courses, mes prix.

## Accéder à l'application

### Version en ligne (téléphone et ordinateur)

https://rbka06.github.io/mon-rayon/

Sur iPhone :
1. Ouvrir le lien dans Safari.
2. Appuyer sur Partager.
3. Sélectionner « Sur l'écran d'accueil ».

### Version locale (développement sur ordinateur)

Avec Live Server :
http://127.0.0.1:5500/

Avec Python :
python -m http.server 8000

Puis ouvrir :
http://localhost:8000/

## Structure du projet

| Fichier | Description |
|---|---|
| index.html | Structure et navigation du site |
| style.css | Design, couleurs et mise en page |
| app.js | Fonctionnalités, calculs et données |
| comparaison.js | Recherche, comparaison des prix et optimisation des courses |
| manifest.json | Configuration de l'application mobile |
| sw.js | Cache et fonctionnement hors connexion |
| icon.png | Icône 192 × 192 pixels |
| icon512.png | Icône 512 × 512 pixels |
| README.md | Présentation du projet |

## Fonctionnalités

- Bibliothèque personnelle de produits
- Comparaison des prix au kg, au litre ou par boîte
- Historique des prix
- Scanner de tickets de caisse
- Reconnaissance des étiquettes
- Liste de courses
- Ajout de photos personnelles
- Importation et exportation des données
- Optimisation des achats dans plusieurs supermarchés
- Calcul des économies potentielles

## Technologies

- HTML : structure
- CSS : design
- JavaScript : fonctionnement
- Tesseract.js : reconnaissance de texte (OCR)
- LocalStorage : stockage des données
- GitHub Pages : hébergement
- PWA : installation sur téléphone

## Confidentialité

Les données sont enregistrées localement dans le navigateur.
Aucun prix n'est recherché sur Internet.
Les données ne sont pas synchronisées entre appareils.