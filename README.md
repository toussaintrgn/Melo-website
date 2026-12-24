# Site de Melo

Site de présentation de [Melo](https://github.com/Polycraft1001/Melo), le lecteur de musique iPhone aux 8 thèmes.

HTML, CSS et JavaScript, sans dépendance ni étape de build.

| Fichier | Contenu |
|---|---|
| `index.html` | textes et structure |
| `styles.css` | les 8 thèmes, repris de `AppSkin.swift`, et la mise en page |
| `app.js` | choix du thème, animation du lecteur, copie de la source, numéro de version |

## Voir le site en local

Ouvre `index.html` dans un navigateur, ou lance :

```sh
python3 -m http.server
```

## Publier avec GitHub Pages

**Settings > Pages > Deploy from a branch**, puis branche `main` et dossier `/ (root)`.

## À savoir

- Les icônes et le numéro de version sont lus depuis la branche `main` du dépôt Melo. Si un fichier y est renommé, il faut adapter `index.html` et `app.js`.
- Le lecteur de la page est une illustration en CSS, pas une capture de l'app.
