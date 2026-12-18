# Validation du krigeage sur des mondes réservés

Quatre familles, 30 graines par famille. Mesures synthétiques bruitées à 30 m, six dispositions dont profils, doublon et point aberrant. La référence régionale est la moyenne des mesures disponibles. La distance inverse utilise le carré de la distance. Les métriques agrègent les points non observés. L’intervalle de couverture est calculé par 2 000 rééchantillonnages de mondes.

| Famille | Zones | RMSE krigeage | RMSE régionale | RMSE distance inverse | Écart RMS standardisé | Couverture 90 % [IC 95 %] |
|---|---|---:|---:|---:|---:|---:|
| paris | bord | 115.7 m | 227.2 m | 139.4 m | 0.71 | 96.9% [95.7%, 97.9%] |
| paris | interieur | 91.4 m | 170.7 m | 98.7 m | 0.69 | 97.2% [95.3%, 98.8%] |
| aquitaine | bord | 190.9 m | 314.6 m | 200.0 m | 0.80 | 94.8% [92.9%, 96.4%] |
| aquitaine | interieur | 131.9 m | 246.5 m | 143.1 m | 0.66 | 97.3% [95.8%, 98.6%] |
| rift | bord | 210.0 m | 354.9 m | 223.7 m | 0.84 | 94.1% [91.1%, 96.7%] |
| rift | interieur | 166.6 m | 294.8 m | 179.9 m | 0.79 | 94.5% [91.9%, 96.7%] |
| permian | bord | 172.4 m | 325.1 m | 198.0 m | 0.68 | 97.3% [96.2%, 98.4%] |
| permian | interieur | 122.5 m | 250.4 m | 138.3 m | 0.61 | 97.9% [96.4%, 99.0%] |

La validation porte sur le noyau de krigeage avec bruit synthétique. La série ne remplace pas une validation des estimations issues des études achetées ni une calibration des probabilités de succès. Les sorties par configuration figurent dans results/krigeage-hors-apprentissage.jsonl.
