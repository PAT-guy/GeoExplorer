# Accès au premier puits à marge positive

La mesure compare 60 graines par mode sur la consolidation scientifique `20270be` et sur le candidat L2 `76d42ae`. Le moteur de jeu est évalué sans modification. Un puits atteint le seuil quand il est en production et que `wellEconomics(w).net` est positif après un passage de mois. Cette marge d’exploitation mensuelle précède fiscalité et financement. Le remboursement de l’investissement initial est une autre mesure.

## Premier résultat d’exploitation positif

| Mode | Parties avec une marge positive avant la fin du mois 60, référence → L2 | Mois médian parmi les parties qui l’atteignent | Décaissement ponctuel net médian, en M$ |
|---|---:|---:|---:|
| Découverte | 60 → 60 | 2 → 2 | 2,52 → 2,36 |
| Junior | 43 → 39 | 4 → 4 | 5,73 → 5,73 |
| Expert | 31 → 26 | 3 → 3 | 4,99 → 5,00 |

Le décaissement ponctuel net est la baisse du budget depuis le lancement après retrait des flux mensuels d’exploitation et de dette. Il inclut les études, le forage et ses régularisations, ainsi que l’effet net des autres opérations ponctuelles. Le coût des études est mesuré séparément au moment de leur paiement. Sur les paires qui atteignent le seuil dans les deux versions, les écarts moyens de dépenses d’études sont de −0,009 M$ en Junior et −0,007 M$ en Expert. Les intervalles bootstrap à 95 % couvrent zéro.

Les écarts de fréquence d’accès au seuil valent −6,7 points en Junior (IC 95 % de −16,7 à +3,3) et −8,3 points en Expert (−18,3 à 0,0). Les cartes Junior et Expert proposent chacune environ 2,8 blocs de moins au-dessus de 40 % de chances de découverte, en moyenne de 18,5 à 15,7. Le premier bloc foré reste à peu près au même rang relatif dans la carte sur les paires où les deux versions forent. La série ne montre pas de hausse nette des coûts de démarrage.

Sur les campagnes complètes déjà mesurées aux mêmes graines, les paires qui atteignent le seuil des deux côtés passent de 29 à 26 victoires en Junior et de 18 à 17 en Expert. Dans les autres paires, les victoires passent de 6 à 2 et de 6 à 1. Il s’agit d’un regroupement descriptif, conditionné par ce que font les deux versions au début de la partie.

## Sensibilité au choix de la coupe

Le robot historique démarre ses coupes hors Découverte au plus haut structural. Quand le guide demande de chercher ailleurs, cette règle peut reproposer le même profil. La stratégie `profils` conserve le premier choix et part ensuite du meilleur haut structural encore dépourvu de sismique 2D. Elle utilise l’information du joueur et ne modifie aucun paramètre du moteur.

Les reprises ciblent les graines où le candidat historique ne lance aucun forage en 60 mois. Les deux versions rejouent les mêmes graines.

| Mode | Graines ciblées | L2 lance un forage avec `profils` | L2 atteint une marge positive avec `profils` | Référence atteint une marge positive avec `profils` |
|---|---:|---:|---:|---:|
| Junior | 7 | 7 | 5 | 7 |
| Expert | 11 | 7 | 2 | 5 |

Dans les quatre reprises Expert du candidat qui restent sans forage, la dernière action affichée est une fracturation que le guide juge trop chère pour le budget disponible, compte tenu de la réserve qu’il exige. Les coûts affichés se situent entre 5,63 et 7,13 M$. Ce sous-échantillon repère un blocage précis. Sa sélection exclut toute extrapolation directe aux 60 graines complètes.

Les mesures soutiennent un essai du guide qui diversifie les coupes, puis vérifie la présence d’une option finançable avant de proposer un puits conventionnel ou une fracturation. Une hausse générale du budget ne découle pas de ces résultats.

## Reproduction

Le script `tools/tests/sim_equilibrage.js` accepte `GEO_SIM_FIRST_WELL=60` et le chemin de la version de jeu avec `GEO_SIM_INDEX`. Lancer le mode et la stratégie `base` en lots de 12 aux décalages 0, 12, 24, 36 et 48. Écrire les journaux dans un répertoire sous les noms `reference-<mode>-base-<décalage>.log` et `candidat-<mode>-base-<décalage>.log`. Lancer ensuite `python3 tools/analyser-premier-puits.py <répertoire-des-journaux> docs/development/results`. Les fichiers `L2-premier-puits-base.jsonl` et `L2-premier-puits-base-paires.json` donnent les observations et les comparaisons appariées.

Pour les reprises ciblées, sélectionner dans le journal initial les graines du candidat dont `firstDrill` vaut `null`. Utiliser la stratégie `profils` et transmettre les indices de graine `(graine − 5) / 97` dans `GEO_SIM_SEED_INDICES`, séparés par des virgules. Les résultats sont dans `L2-premier-puits-profils.jsonl`.
