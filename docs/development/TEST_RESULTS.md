npm ci avec cache temporaire, Playwright 1.63.0, Chromium Headless Shell 1243. Premier lancement interrompu (Chromium système refuse file://). Relance sur copie isolée de main. Inventaire de 271 scripts. Captures accueil et jeu 1366 × 768 et sauvegarde 5151 locales.
L7 — node --test tools/runner.test.js réussi. Historique complet exigé pour les quatre anciennes versions. CI distante à vérifier.
L6 — export_import, sauvegardes_anciennes (V4.45, V4.56, V4.63, V4.71), import_integrite et pwa_offline réussis. Cache simulé.
L1 — reservoir_secondaire, injection_co2, pvt_bilan_matiere et approfondissement réussis.
L4 — datum_zero et volume_couches réussis. Épaisseurs 50 et 50 m pour les toits 0 et 100 m.
L5 — arrets_physiques reproduit avant correction 1 000 unités cumulées sur chacun des deux puits à l’arrêt. Réussi après correction, ainsi que informateur.
L6 — import_quota, import_integrite, export_import et sauvegardes_anciennes réussis avec restauration transactionnelle. L5 — production_avancee, fluides_qualite, eau_bsw et injection_eau réussis.
L9 — carte_mobile_compacte échoue sur main à 368 px. Après ajustement de la barre, grille à 322 px, cellules de 28 px. carte_mobile_compacte, tactile_mobile et cartes_fluides_mobile réussis.
GEO-007 : source_secondaire_absente et systemes_superposes réussis. DRL-001 : fenetre_programme et programme_forage réussis. SPA-003 : volume_couches réussi, dont deux déplacements au clavier et ouverture de la fiche.
CI #438 (L3) : 242 réussites et trois échecs. Les fixtures autosave, pwa_offline et reservoirs_secondaires ont été corrigées et leurs tests repassent localement. Le contrôle anglais intégral du candidat corrigé est vert.

La série GitHub 442 de l’intégration termine avec 244 réussites, 26 observations, 3 mesures et 6 exclusions. La série 440 du candidat L3 a un échec isolé sur rig_forage. Le test utilisait des tirages différents à chaque lancement. Sur 160 scénarios reproductibles, le test local passe avec les seuils précédents. Les stratégies sans anticipation enregistrent 0,33 contre 0,11 et 0,69 contre 0,26 venues par puits dans les deux comparaisons. Une nouvelle suite GitHub a été déclenchée pour L3.
