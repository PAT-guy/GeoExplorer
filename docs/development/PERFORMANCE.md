Graine 5151, lancement synchrone labOptLaunch 76,4 ms sur une exécution. Hors rendu différé, insuffisant pour conclure sur les performances.

## Mesures L9

Exécuter node tools/benchmark.js depuis la racine, en passant éventuellement un autre index.html en argument. Chromium 153, Paris 15 × 15, graine 5151, une chauffe puis cinq mesures. Les fichiers results/before.jsonl et results/after.jsonl contiennent les valeurs brutes. Le temps de restauration comprend le rendu synchrone et exclut le rafraîchissement écran.

| Largeur | Géologie avant → après (ms) | JSON avant → après (ms) | Reprise avant → après (ms) |
|---|---|---|---|
|390|8,9 → 8,5|12,2 → 7,6|11,2 → 12,0|
|768|8,0 → 8,0|8,9 → 9,6|16,5 → 14,6|
|1366|6,9 → 7,7|6,4 → 12,1|11,1 → 18,7|

Le ralentissement mesuré à 1366 px mérite une seconde série sur machine dédiée. Ces petites séries ne permettent pas d’en attribuer la cause. Tailles de fenêtres simulées sur ordinateur.
