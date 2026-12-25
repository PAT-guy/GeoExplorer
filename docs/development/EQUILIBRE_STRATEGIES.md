# Étudier avant de forer rapporte-t-il ? (mesuré sur la V5.307)

Soixante mondes par mode, à terre, les mêmes pour tous les joueurs. Hasard du jeu fixé par la graine. Tous les témoins ont la même règle d'argent : deux forages à la fois, 1 M$ gardé. Seule l'information achetée change. La gravimétrie est obligatoire avant tout forage : même le joueur « au hasard » la paie.

| Joueur | Découverte | Junior | Expert |
|---|---|---|---|
| Au hasard | 90 % | 30 % | 22 % |
| Hauts gravimétriques | 93 % | 52 % | 43 % |
| Sommets gravimétriques seulement | 58 % | 48 % | 43 % |
| 2D puis 3D | 93 % | 68 % | 63 % |
| 3D sur 24 blocs avant de forer | 93 % | 72 % | 58 % |
| Guide du jeu | 95 % | 67 % | 62 % |
| Vérité connue (plafond) | 97 % | 87 % | 85 % |

*Part de parties gagnées.*

Écart entre le guide et le hasard, avec intervalle à 95 % (3 000 rééchantillonnages des paires) :

| Mode | Victoires | Gain final |
|---|---|---|
| Découverte | +5 points [-2 ; 13] | +1,2 M$ [0,1 ; 2,5] |
| Junior | +37 points [23 ; 50] | +17,8 M$ [13,3 ; 22,4] |
| Expert | +40 points [27 ; 53] | +12,3 M$ [8,7 ; 16,0] |

## Lecture
- Junior et Expert : étudier paie nettement. Le guide n'est pas battu par les témoins qui achètent plus de 3D (écarts non significatifs).
- Découverte : le hasard gagne presque aussi souvent, avec 30 puits secs par partie contre 7 pour le guide.
- La 2D ne donne aucune probabilité de succès : dans le moteur, elle précise la profondeur et signale une faille. La décision vient de la 3D.

## Limites
- Des robots, pas des humains. En Expert, ils jouent sans la règle « désigner la cible soi-même » : un humain y a la tâche plus dure.
- Bassins : Paris en Découverte ; Paris, rift, Aquitaine et marge passive ailleurs. Ni mer, ni fracturation.
- La valeur finale plafonne près de l'objectif, car la partie s'arrête à la victoire.

## Refaire la mesure
`GEO_SIM_ROWS=1 GEO_SIM_RANDOM=1 node tools/tests/sim_equilibrage.js junior 60 t_hasard`

Joueurs : `t_rien`, `t_hasard`, `t_gravi`, `t_sommet`, `t_3d`, `t_tout`, `t_omni`, et `base` pour le guide.

## Réglage de la Découverte (V5.308)
Un puits y coûte 2,5 fois plus cher. Budget, objectif et durée inchangés. Réglage choisi sur 60 mondes, puis contrôlé sur 180 mondes jamais utilisés pour le choisir :

| Coût des puits | Guide | Au hasard | Mondes |
|---|---|---|---|
| ×1 (avant) | 97 % | 90 % | 60 |
| ×2,5 (retenu) | 88 % | 52 % | 180 |
| ×3 | 87 % | 35 % | 120 |

Le guide figeait le temps quand l'action conseillée dépassait la trésorerie : les puits ne rapportaient plus rien et la partie restait coincée. Avec des puits plus chers, cela aurait bloqué une partie sur trois environ. Le temps s'écoule maintenant dans ce cas.
