# Comparaison des distributions de charge L2

Comparaison appariée de 990 mondes par version, soit 11 familles, 3 tailles et 30 graines. V5.283 contre ca7f9b2. Les données portent sur la géologie générée. Le commit ultérieur de bilan par phase ajoute des comptes sans recalibrer les cartes.

| Taille | Pg moyenne avant → après | Blocs Pg ≥ 0,5 avant → après |
|---|---|---|
| 12 | 15.5% → 10.0% | 14.4 → 11.7 |
| 20 | 14.7% → 10.4% | 35.5 → 34.9 |
| 30 | 14.8% → 11.0% | 81.8 → 86.9 |

Le résidu absolu maximal du bilan est 5.4e-12 en unités relatives. Les signatures historiques restent conservées dans le test. La comparaison ne mesure ni les chances de finir une partie ni le temps de retour.

## Premières simulations Expert

Les 60 graines suivent la même suite de départ du robot. Les valeurs sont des mesures locales et ne permettent pas d’établir une dominance entre stratégies.

| Branche et stratégie | Victoires sur 60 | Valeur nette médiane | Mois moyens |
|---|---:|---:|---:|
| Intégration, guide | 24 | 6,6 M$ | 169 |
| Intégration, priorité zone 3D | 25 | 13,4 M$ | 150 |
| Intégration, stratégie frac | 24 | 5,9 M$ | 176 |
| L2, guide | 20 | 6,6 M$ | 185 |

La médiane du guide est identique dans cette série, mais le nouveau modèle produit quatre victoires de moins et des parties plus longues en moyenne. La série L2 précède le changement des potentiels secondaires 7647ab0. Les observations individuelles par graine et les autres modes restent nécessaires pour comparer le risque économique.
