# Transport près des failles

La fermeture créée par une faille seule vaut au plus 0,15, sous le seuil générique d’accès à la migration de 0,25. Le générateur peut donc reconnaître un piège de faille et l’exclure des destinations de la charge en l’absence d’une autre fermeture. Dans cette expérience, une faille classée piège entre dans la distribution avec sa capacité existante. Une faille drain traversant la couverture conserve la fraction de charge représentée par son score local d’étanchéité. La part qui s’échappe alimente les pertes comptabilisées.

| Série | Variante | Pg moyenne piège / hors faille | Pg moyenne drain / hors faille | Part des blocs parisiens au-dessus de 40 % |
|---|---|---:|---:|---:|
| Historique | Initiale | 1,07 | 0,48 | 7,4 % |
| Historique | Petits pièges inclus | 2,25 | 0,48 | 7,2 % |
| Historique | Petits pièges et fuites | 2,25 | 0,17 | 7,2 % |
| Réservée | Initiale | 1,30 | 1,22 | 9,0 % |
| Réservée | Petits pièges inclus | 2,40 | 1,35 | 9,9 % |
| Réservée | Petits pièges et fuites | 2,40 | 0,20 | 9,9 % |

Chaque série couvre 60 cartes pour les failles et cinq cartes pour Paris. Le résidu absolu maximal de conservation par phase pour la variante complète est inférieur à 3 × 10⁻¹³ dans ces séries. Les ratios associent des populations différentes de blocs et ne représentent pas des facteurs causaux. Le score de fuite reste une approximation du modèle. La calibration de Paris est toujours ouverte. Les signatures du candidat de recette et les seuils de test sont conservés pendant l’expérience.

`node tools/mesurer-transport-failles-L2.cjs <index-de-référence> index.html` rejoue les séries dans Chromium.
