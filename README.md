# Site de Melo

Site de présentation de [Melo](https://github.com/toussaintrgn/Melo), le lecteur de musique aux 18 thèmes pour iPhone et Android.

**Voir le site : [toussaintrgn.github.io/Melo-website](https://toussaintrgn.github.io/Melo-website/)**

HTML, CSS et JavaScript, sans dépendance ni étape de build.

| Fichier | Contenu |
|---|---|
| `index.html` | textes, structure, liens de téléchargement de secours |
| `assets/css/site.css` | mise en page ; les couleurs, polices et formes sont des variables |
| `assets/js/themes.js` | les 18 thèmes, repris de `AppSkin.swift` et `SignatureThemes.swift` |
| `assets/js/scenes.js` | scènes du lecteur, fonds, barres de lecture et visualiseur (canvas) |
| `assets/js/app.js` | changement de thème, démos, installation, versions lues sur GitHub |
| `assets/fonts/` | polices libres et leurs licences |
| `assets/screenshots/` | emplacement et liste des captures à prendre |

## Voir le site en local

```bash
python3 -m http.server
```

`?theme=disco` dans l'adresse ouvre le site avec un thème précis.

## Publier avec GitHub Pages

**Settings > Pages > Deploy from a branch**, puis branche `main` et dossier `/ (root)`.

## À savoir

- Les tags `v*` (iPhone) et `android-v*` (Android) sont lus séparément. Si l'API GitHub ne répond pas, les versions écrites dans `index.html` sont utilisées : pense à les mettre à jour.
- Le lecteur et les widgets de la page sont des reconstitutions, pas des captures. Les titres et artistes sont fictifs.
- Le bouton Pause arrête aussi les animations. « Réduire les animations » est respecté.
