Graine 5151, lancement synchrone labOptLaunch 76,4 ms sur une exécution. Hors rendu différé, insuffisant pour conclure sur les performances.

## Mesures L9

Exécuter node tools/benchmark.js depuis la racine, en passant éventuellement un autre index.html en argument. Chromium 153, Paris 15 × 15, graine 5151, une chauffe puis cinq mesures. Les fichiers results/before.jsonl et results/after.jsonl contiennent les valeurs brutes. Le temps de restauration comprend le rendu synchrone et exclut le rafraîchissement écran.

| Largeur | Géologie avant → après (ms) | JSON avant → après (ms) | Reprise avant → après (ms) |
|---|---|---|---|
|390|8,9 → 8,5|12,2 → 7,6|11,2 → 12,0|
|768|8,0 → 8,0|8,9 → 9,6|16,5 → 14,6|
|1366|6,9 → 7,7|6,4 → 12,1|11,1 → 18,7|

Le ralentissement mesuré à 1366 px mérite une seconde série sur machine dédiée. Ces petites séries ne permettent pas d’en attribuer la cause. Tailles de fenêtres simulées sur ordinateur.

## Rotation du volume sous Chromium

Graine 5151 et bassin parisien. 30 rotations après 5 images de chauffe par cas. Émulation tactile et DPR 2 sous 1 000 px. La durée de rendu mesure le dessin synchrone. Les intervalles entre images incluent l’ordonnancement du navigateur. Les tâches en arrière-plan ont pu peser sur la mesure.

| Largeur | Grille | Fenêtre | P95 rendu, ms | P95 image, ms |
|---|---|---|---:|---:|
| 390 | 12 | 1 × 1 | 0.90 | 33.30 |
| 390 | 12 | 4 × 4 | 4.00 | 33.30 |
| 390 | 12 | 6 × 6 | 13.90 | 66.60 |
| 390 | 20 | 1 × 1 | 3.20 | 33.40 |
| 390 | 20 | 4 × 4 | 35.40 | 50.10 |
| 390 | 20 | 6 × 6 | 39.80 | 66.70 |
| 390 | 30 | 1 × 1 | 3.50 | 16.80 |
| 390 | 30 | 4 × 4 | 3.90 | 50.00 |
| 390 | 30 | 6 × 6 | 30.40 | 50.00 |
| 768 | 12 | 1 × 1 | 5.10 | 50.10 |
| 768 | 12 | 4 × 4 | 46.70 | 83.40 |
| 768 | 12 | 6 × 6 | 8.00 | 66.80 |
| 768 | 20 | 1 × 1 | 11.00 | 66.70 |
| 768 | 20 | 4 × 4 | 38.40 | 83.40 |
| 768 | 20 | 6 × 6 | 11.50 | 100.00 |
| 768 | 30 | 1 × 1 | 0.80 | 50.00 |
| 768 | 30 | 4 × 4 | 7.90 | 100.00 |
| 768 | 30 | 6 × 6 | 40.00 | 83.30 |
| 1366 | 12 | 1 × 1 | 2.30 | 50.00 |
| 1366 | 12 | 4 × 4 | 4.30 | 50.00 |
| 1366 | 12 | 6 × 6 | 8.90 | 83.40 |
| 1366 | 20 | 1 × 1 | 2.20 | 50.00 |
| 1366 | 20 | 4 × 4 | 8.10 | 33.40 |
| 1366 | 20 | 6 × 6 | 40.20 | 66.70 |
| 1366 | 30 | 1 × 1 | 0.60 | 50.00 |
| 1366 | 30 | 4 × 4 | 11.90 | 66.60 |
| 1366 | 30 | 6 × 6 | 9.90 | 50.00 |

Données brutes dans results/volume-chromium.jsonl. La mémoire est l’estimation du tas exposée par Chromium. Les appareils physiques, Safari/iOS, les failles et biseaux synthétiques restent à mesurer.
