# Suivi des 29 constats de l’audit

Référence 8141bb7, onglet Constats. La recette contractuelle reste ouverte.

| Identifiant | Priorité | Constat | Traitement |
|---|---|---|---|
| GEO-001 | P1 | Sauts de maturation à 60 et 150 °C | L2 en recette. Courbes continues testées. La géométrie des 33 mondes de référence est préservée. La calibration de Paris reste ouverte. |
| GEO-002 | P1 | Périmètre de distribution incohérent | L2 en recette. Conservation par cuisine et par phase testée. L’écart de probabilité entre pièges de faille et blocs hors faille reste à expliquer. |
| PET-001 | P1 | Plafond du réservoir principal appliqué aux puits secondaires | Intégré après CI 443. Plafonds indépendants testés sous EOR. |
| PHY-001 | P1 | Pression secondaire divisée par dix | Intégré. 294 bar à 3 000 m et reprise des anciennes valeurs identifiables. |
| PHY-002 | P1 | PVT et EOR lisent le réservoir principal | Partiel. Contexte des puits secondaires corrigé. V5.304 : criblage et gain de réserves de la récupération assistée calculés sur le réservoir produit (test eor_reservoir_produit.js). V5.305 : une complétion ajoutée suit le déclin, l'eau, le gaz associé et la qualité de son propre réservoir (test completion_ajoutee.js). Limites : les méthodes de récupération n'agissent que sur le réservoir de départ, et les complétions des anciennes parties gardent leur économie. |
| PRD-001 | P1 | Équivalence de revenu incorporée au débit matière | Intégré après CI 443. Débits natifs, séries mensuelles et plafonds testés. |
| PRD-002 | P1 | Déplétion comptabilisée pendant un arrêt | Intégré. Arrêts et reprise testés avec grève et tempête. |
| SPA-001 | P1 | Le toit valide à 0 m devient une case manquante | Intégré. Les toits 0 et 100 m donnent deux épaisseurs de 50 m. |
| TEC-002 | P1 | Validation de schéma et import partiellement appliqué | Corrigé partiellement. Restauration après quota et anciennes versions vérifiées. Les registres importés sont contrôlés, y compris les séries par complétion. La validation exhaustive du schéma reste ouverte. |
| DRL-001 | P2 | Le programme conseillé contrôle surtout le pore | Conseil fondé sur les deux bornes et affichage des sections sans densité compatible. Tests synthétiques et programme_forage réussis. |
| GEO-003 | P2 | Potentiel organique sans bilan explicite | À traiter. Expliciter potentiel, transformation et bilan. |
| GEO-004 | P2 | Seal de faille réduit à un score | Verdict relié au modèle en V5.303 : roches (juxtaposition, SGR) et risque d'ouverture selon l'orientation, chance de retenir calibrée sur 94 mondes. Limite : dans ces colonnes les roches scellent presque toujours, seule l'ouverture distingue les failles. |
| GEO-005 | P2 | Pétrophysique secondaire échantillonnée par rôle | Ouvert. Documenter les hypothèses par rôle. |
| GEO-006 | P2 | ETA dépend du côté de la carte | L2 en recette. La compensation de grille intervient dans le score de charge. Le bilan conserve ses volumes par cuisine. |
| GEO-007 | P2 | Probabilité positive malgré l’absence certaine de source | L2 en recette. Les pièges conventionnels sans apport modélisé et les systèmes secondaires sans potentiel ont une Pg nulle. Origine et conservation au rechargement testées. |
| PED-001 | P2 | Gain économique dépendant du preset et de l’information | En cours. Comparaison appariée du guide en Découverte, Junior et Expert. Comparaison élargie faite sur la V5.307 (EQUILIBRE_STRATEGIES.md) : étudier paie en Junior et en Expert, presque pas en Découverte. Découverte réglée en V5.308 (puits ×2,5). Équilibre des durées encore ouvert. |
| PET-002 | P2 | Type de volume déduit d’une vérité cachée | Intégré après CI 443. Deux scénarios avant identification du fluide. |
| PET-003 | P2 | Volume en place conditionnel et incertitude paramétrique | Partiel. NTG et récupération expliqués dans le glossaire. |
| PHY-003 | P2 | Facteur Z figé | Corrigé en V5.307. Z de Hall et Yarborough, Bg selon la profondeur pour les volumes et la PVT (test facteur_z.js). Densité du gaz fixée à 0,65 hors puits à huile ; pression hydrostatique. |
| PHY-004 | P2 | Compaction secondaire à longueur fixe | Échelle exponentielle fixe de 3 500 m expliquée en FR et EN. |
| PRD-003 | P2 | Pression relative calibrée pour le jeu | Limite de la déplétion relative ajoutée au glossaire. Pression par complétion sur L3. |
| SPA-002 | P2 | Rejet visualisé et géométrie lissée | Mesuré sur un cas synthétique. Le volume 3D étale un rejet de 230 m sur une maille. Il affiche donc 23 m de variation sur le dixième de maille centré sur le plan, contre 230 m pour la marche géologique. Corrigé en V5.294 pour les failles classées « probables » : marche nette à la limite des blocs dans la surface 3D, le volume et la carte structurale (test zone_3d_repere.js). Depuis la V5.295, les fermetures suivent la même surface décalée et s'arrêtent contre une faille jugée étanche (test fermeture_faille.js). Depuis la V5.296, la détection croise le saut de profondeur avec l'azimut lu par la sismique 3D : environ 80 % des failles « probables » sont justes sur les zones couvertes en 3D, contre 41 % avant (test failles_sismique3d.js). Avec la 2D seule (V5.297), un saut en terrain ondulé passe de « probable » à « possible » : 69 % des « probables » sont justes contre 57 % avant (test failles_sismique2d.js). |
| SPA-003 | P2 | Sélection du volume calculée sur le plan haut | Sélection sur faces et navigation clavier vérifiées sous Chromium. Appareils physiques à vérifier. |
| STA-001 | P2 | Krigeage et facteurs de risques à calibrer hors apprentissage | 120 mondes réservés. Krigeage plus précis que deux références dans cette série. Probabilités de la sismique 3D vérifiées sur 48 mondes (écart de 4 points au plus par tranche). V5.298 : l'effet d'une découverte voisine et les classes d'anomalie d'amplitude sont calés sur la réussite mesurée (test voisinage_calibre.js). V5.299 : chances des réservoirs secondaires recentrées, sismique 3D prise en compte après la diagraphie d'un sondage, fluide caché sur la carotte d'un sondage (test apres_forage_calibre.js). |
| TEC-001 | P2 | Fallback PWA HTML pour ressource statique | Intégré. Fallback réservé aux navigations, réponse 503 testée par simulation. |
| TST-001 | P2 | Le résumé CI compte des mesures comme succès | Intégré. Délais, erreurs, observations et mesures distingués. Suite CI en cours de vérification. |
| PHY-005 | P3 | Conversions Standing cohérentes, référentiels à expliciter | Partiel. Conversions et hypothèses documentées, contrôle du référentiel à terminer. |
| TEC-003 | P3 | Branche par défaut divergente de main | Documenté. Branche par défaut différente de la référence main. |
| TEC-004 | P3 | Capture isolée dans undefined/ | Capture ajoutée par 821deae dans la PR 196. Aucune référence textuelle trouvée dans le dépôt. Retrait non effectué. |
