# Protocole d'implémentation : réservoirs secondaires (V5.275 à V5.278)

Destinataire : un agent IA qui code dans `index.html` (jeu GeoExplorer, fichier unique). Ce document est exécutable étape par étape. Ne rien faire qui n'y est pas écrit ; en cas de doute ou de résultat imprévu, **s'arrêter et rapporter**, ne pas improviser un ajustement.

Validé par : Guy (à faire avant de coder, voir §0.3).

---

## 0. Cadre

### 0.1 Objectif (décision de Guy)

Faire varier la colonne d'un bassin à l'autre et à l'intérieur d'un bassin, pour que le joueur doive **chercher dans tout le log** d'autres systèmes pétroliers possibles. Décisions déjà prises :

| Point | Décision |
|---|---|
| Nombre | 0 à 3 réservoirs secondaires par colonne |
| Charge | calculée « selon le système réel » par `computeSystems`, sans fréquence imposée |
| Noms | formations réelles du bassin (liste §2.6), jamais génériques dans un bassin nommé |
| Désactivation | préréglage **Découverte** (pas le niveau Junior : un Junior en Complet les a) |
| Au-dessus du réservoir principal | oui, avec fuite de charge par les failles (V5.277) |
| Effets de forage | couche dure, pertes de boue, venue (V5.278) |
| Ordre | V5.275 retour arrière, V5.276 sous le réservoir, V5.277 au-dessus, V5.278 forage |

### 0.2 Invariants (vérifiés à chaque étape, un seul manquement = arrêt)

- **I1.** Le système principal ne bouge pas : les empreintes `PRIM` de `tools/tests/systemes_superposes.js` restent **identiques** à celles d'après V5.275. Si une empreinte change, il y a une fuite (indice ou flux aléatoire) : chercher la cause, ne pas redéfinir l'empreinte.
- **I2.** L'épaisseur totale de chaque colonne, bloc par bloc, est conservée au millimètre près (on découpe, on n'insère pas). Profondeur de la roche-mère et du socle identiques avec ou sans la fonction.
- **I3.** Fonction désactivée (`LABOPT.secres === false`) = jeu strictement identique à V5.275 : suite complète au même résultat.
- **I4.** Hydrogène et hélium (`RESOURCE_BASINS`) : jamais de réservoir secondaire.
- **I5.** Aucune inversion d'âge (filtre `layerAge`).
- **I6.** Sauvegarde puis rechargement : colonnes, systèmes et estimations identiques.

### 0.3 Avant de coder

1. Guy valide la liste de formations §2.6 (les lignes marquées « à vérifier » en particulier). Sans validation, coder avec les seules lignes marquées « sûr ».
2. Lire en entier : `addLowerSystem` et `addUpperSystem` (vers index.html:3141-3198), `computeSystems` (vers 3202), le bloc de `generateGeology` qui appelle `buildStratigraphy` (vers 3238-3250) et la construction des horizons par bloc (vers 3500-3520), `sysEstimate` (vers 6237), `packBlocks`/`unpackBlocks` (vers 13457-13490), `LAB_DEFAULT_OPT`/`LAB_PRESETS` (vers 9996-10017). Les numéros de ligne bougent : toujours rechercher par nom de fonction.

### 0.4 Conventions du projet (obligatoires)

- Textes visibles bilingues : `TR('fr','en')` ; noms de formations : `TRN('fr','en')`.
- Français rigoureux, **jamais de tiret cadratin**, jamais le mot « subsurface ». Commentaires courts, une ligne, préfixés de la version (`// V5.276 : …`).
- À chaque version : `<title>GeoExplorer V5.27x</title>`, une entrée dans `tools/README.md` (format des entrées existantes : quoi, pourquoi, mesures, tests).
- Tests Playwright dans `tools/tests/*.js` : terminent par `TOUT OK` ou `ECHECS: n`. Lancer un test : `node tools/tests/<nom>.js`. Suite complète (~25 min) : `node tools/run_tests.js --skip sim_` en arrière-plan, sortie dans un fichier.
- Les tests régénèrent `alertes_prix.png` : faire `git checkout alertes_prix.png` avant chaque commit, ne jamais le committer.
- Jamais de test désactivé, sauté ou affaibli pour obtenir du vert. Un seuil ou une graine ne se change que dans le cas B du §0.5, avec commentaire.
- Fichiers temporaires dans le répertoire de travail temporaire de la session, pas dans le dépôt.

### 0.5 Classer un test en échec

| Cas | Reconnaître | Action |
|---|---|---|
| A. Bug | erreur JS, valeur absurde (NaN, épaisseur négative, vide sur la coupe), invariant I1 à I6 violé | corriger le code, jamais le test |
| B. Dérive attendue | le test cherche une graine ou un bloc précis qui n'a plus la même configuration, ou compte des couches par indice fixe, alors que le comportement vérifié reste vrai | adapter le test (nouvelle graine trouvée par script, ou recherche par rôle au lieu d'indice), commentaire `// V5.27x : …` avec l'ancienne valeur |
| C. Changement de comportement | une mesure de jeu change (probabilité, revenus, profondeur, fluide) | **arrêt**, rapporter les chiffres à Guy |

---

## 1. V5.275 : retour arrière de V5.274

But : revenir exactement à la génération d'avant V5.274, en gardant le seul correctif utile (une roche-mère érodée n'affiche plus « 0 m » dans le rapport de frac).

1. Dans `buildStratigraphy`, bloc des intercalaires : rétablir le texte d'avant V5.274 (`git show 0c545d8:index.html` pour le copier) :
   - garde `if(!bc){`,
   - tirage `roll < 0.2 ? 0 : roll < 0.5 ? 1 : roll < 0.8 ? 2 : 3`,
   - commentaire d'origine.
2. Dans la boucle des lacunes d'érosion, retirer la garde `&& !seq[j].includes('#x')` (elle n'existait pas avant et changerait les bassins génériques).
3. Garder dans `shaleTrue` la ligne `if(h.hiatus || (h.thicknessLocal ?? h.thickness ?? 0)<=0){ out.why='absent'; return out; }`.
4. Tests :
   - `tools/tests/systemes_superposes.js` et `tools/tests/sel_un_corps.js` : rétablir la version de `0c545d8` (`git show 0c545d8:<chemin> > <chemin>`) ;
   - `tools/tests/charbon_toc.js` : garder le filtre `coalFrac` (cohérent avec le point 3), remettre le seuil `r.coal>50` et retirer le commentaire du seuil.
5. `<title>` V5.275, entrée README (« V5.274 retiré : ses couches ajoutées décalaient la roche-mère et 16 tests ; seul le correctif de `shaleTrue` est gardé »).
6. Vérification : `diff <(git show 0c545d8:index.html) index.html` ne doit montrer que le titre, `shaleTrue` et la fonction V5.273 (`productivityLine`). Puis suite complète : **tout vert**. Sinon arrêt.
7. Commit, push.

---

## 2. V5.276 : réservoirs secondaires sous le réservoir principal

### 2.1 Option de jeu

- `LAB_DEFAULT_OPT` : ajouter `secres:true`.
- `LAB_PRESETS.decouverte.o` : ajouter `secres:false`. Les autres préréglages héritent de `true`.
- Pas de case à cocher dans l'écran d'options (décision implicite : réglage lié au préréglage). Si une option non listée est retirée par `labNormOpt`, vérifier qu'elle survit (elle devrait, `labNormOpt` fusionne avec `LAB_DEFAULT_OPT`).
- Conséquence voulue pour les tests : un test qui appelle `generateGeology` directement tourne sous `LABOPT` par défaut (préréglage Découverte), donc **sans** réservoirs secondaires. Les tests qui lancent une partie en mode `expert` ou `expedition` les ont.

### 2.2 Indice d'origine `oi` (contre la dérive des tirages)

Découper une couche ajoute des éléments au tableau : tous les indices en dessous glissent. Or plusieurs tirages sont indexés sur l'indice de couche. Règle : **chaque horizon reçoit `oi`, son indice avant découpe**, et tout tirage indexé sur une couche utilise `oi` quand il existe.

1. Dans la fonction de découpe (§2.3), avant de modifier la colonne : `col.forEach((l,i)=>{ l.oi = i; })`. Les morceaux neutres et le réservoir issus d'une couche d'indice `p` reçoivent `oi = p`. Le réservoir reçoit en plus `sk = 'sec' + k` (clé de tirage propre, k = rang du réservoir secondaire dans la colonne).
2. Construction des horizons par bloc (`labThArr = localStrat.map((layer,i)=> … labThickFactor(i, …))`) : remplacer `i` par `(layer.oi ?? i)` dans l'appel à `labThickFactor`.
3. `computeSystems`, tirage de la charge : `makeRng(seedToInt(c.seedKey+'|'+ri))` devient `makeRng(seedToInt(c.seedKey+'|'+(h.sk ?? h.oi ?? ri)))`.
4. `sysEstimate` : `SR('sysest', \`${b.id}|${q.ri}|${sd}\`)` devient `SR('sysest', \`${b.id}|${b.horizons[q.ri]?.sk ?? b.horizons[q.ri]?.oi ?? q.ri}|${sd}\`)`.
5. **Recherche obligatoire** de tout autre tirage indexé sur une couche, avec ces commandes :
   ```
   grep -n "labHash(\s*i\|labHash(\s*li\|labHash(\s*ri" index.html
   grep -n "SR(\s*'[a-z]*',\s*\`[^\`]*\${\(i\|li\|ri\|q.ri\|k\)}" index.html
   grep -n "seedToInt([^)]*+\s*\(i\|li\|ri\)\b" index.html
   ```
   Chaque résultat dont l'indice désigne un horizon passe à `oi`. Lister dans le README ceux qui ont été modifiés.
6. Sans découpe, `oi` vaut l'indice lui-même et `sk` n'existe pas : invariant I3 garanti par construction.

### 2.3 Fonction de découpe

Nouvelle fonction, placée juste après `addUpperSystem` :

```
function addSecondaryReservoirs(cols, basinType, seed, reservoirIdx)
```

Appel dans `generateGeology`, **après** la ligne de `addUpperSystem` et après le calcul de `unconf.iu`, **avant** `const reservoirIdx = STRAT.findIndex(…)`. Passer l'indice du réservoir principal calculé localement par `STRAT_PROVINCES[0].findIndex(l=>l.role==='reservoir' && !l.upperSys)`. Garde d'entrée :

```
if(!LABOPT.secres || RESOURCE_BASINS[basinType]) return 0;
```

Corps, dans cet ordre :

1. Flux aléatoire propre : `const rx = makeRng(seedToInt(seed+'|reservoirs-secondaires'));`. Aucun appel à `rng` du flux principal.
2. Nombre visé : `u = rx()` ; `n = u<0.25 ? 0 : u<0.60 ? 1 : u<0.85 ? 2 : 3`. Si `n===0`, retourner 0.
3. Couches hôtes candidates, déterminées sur la province 0 puis contrôlées sur toutes (même séquence de rôles partout) : indice `p > reservoirIdx`, rôle `neutral_top` ou `neutral_mid`, sans `lowerSys`, sans `upperSys`, sans `hiatus` dans **aucune** province, avant le socle. Si aucune, retourner 0.
4. Pour k = 0 … n-1 : tirer une hôte parmi les candidates (`Math.floor(rx()*len)`), une même hôte peut recevoir plusieurs réservoirs.
5. Formation : dans `BASIN_COLUMNS[basinType].pools['reservoir#sec']` (bassins nommés) ou dans le pool générique §2.6 (bassins `random`, `rift`, `passive`, `foreland`). Filtre d'âge : l'âge de la formation (`layerAge`) doit **chevaucher** l'âge de la couche hôte. Si l'hôte n'a pas d'âge, l'âge de la formation doit être compris entre l'âge le plus vieux des couches au-dessus et le plus jeune des couches en dessous. Ne pas réutiliser une formation déjà placée dans la colonne. Bassin nommé sans formation valide : **ne pas** placer ce réservoir (jamais de générique dans un bassin nommé).
6. Propriétés du réservoir, tirées sur `rx` : `thickness` 15 à 40 m (`15 + Math.floor(rx()*26)`), `porosity` 10 à 30, `permeability` `Math.pow(10, rx()*3-1)`, `vshale` 5 à 25, `toc:null`, `role:'reservoir'`, `secRes:true`, `oi` de l'hôte, `sk`.
7. Découpe, province par province : l'hôte d'épaisseur nominale T devient `[n0, r1, n1, …, rm, nm]` (m réservoirs dans cette hôte). Les morceaux neutres sont des copies de l'hôte (`{...hôte, secPart:j, oi:hôte.oi}`) d'épaisseurs tirées pour que la somme fasse exactement T. Contrainte : chaque morceau neutre ≥ 15 m. Si T < Σr + 15×(m+1) dans une province, le réservoir y a une épaisseur nominale 0 et l'épaisseur va aux morceaux neutres (la séquence de rôles reste identique entre provinces).
8. Toutes les provinces ou aucune, comme `addLowerSystem` : sauvegarde `backup`, restauration si un contrôle échoue.
9. Retourner le nombre total de couches ajoutées.

### 2.4 Lentilles (variation dans le bassin)

Un grès secondaire n'existe que sur une partie de la carte.

1. Dans `generateGeology`, après `sysFields` : un champ par réservoir secondaire, `lensK = smoothField(gridSize, Math.max(2, Math.round(3*sizeScale)), makeRng(seedToInt(seed+'|lentille|'+k)))`.
2. Facteur au bloc : `lens = clamp((lensK(x,y) - 0.35)/0.15, 0, 1)` (présent sur environ la moitié de la carte, bords progressifs).
3. Dans la construction des horizons par bloc, après `labThArr` : pour chaque réservoir secondaire d'indice j, `r = labThArr[j]`, `perdu = r*(1-lens)`, `labThArr[j] = r - perdu`, puis `labThArr[j-1] += perdu/2` et `labThArr[j+1] += perdu/2` (les deux morceaux neutres voisins). Somme conservée (I2).
4. Les trois couches d'une même hôte prennent le même `labThickFactor` (même `oi`) : la somme reste égale à l'ancienne épaisseur de l'hôte.

### 2.5 Probabilité de charge (`computeSystems`)

Aucun changement de formule pour les réservoirs existants. Pour `h.secRes` seulement :

- **Piège, réservoir, charge** : formules inchangées. La recherche de roche-mère montante traverse les morceaux neutres (rôle neutre, pas `seal`), ce qui est voulu.
- **Couverture** : aujourd'hui une couche du dessus sans rôle `seal` vaut 0,55. Pour `h.secRes` dont la couche du dessus a `secPart !== undefined` : `sealLith = clamp(0.55 + ((above.vshale ?? 40) - 20)/50*0.4, 0.55, 0.95)` (marne ou argile, bonne couverture ; grès, mauvaise).
- Tirage de présence d'hydrocarbures : clé `sk` (§2.2).

### 2.6 Formations

Ajouter dans `BASIN_COLUMNS.<bassin>.pools['reservoir#sec']` des objets au format des pools existants (`id`, `name:TRN(…)`, `lith:TRN(…)`, `col`, `light`), et leur âge dans `STRAT_AGE_BY_ID` (`id:[début_Ma, fin_Ma, 'étage fr', 'stage en']`). Identifiants uniques, préfixe du bassin.

| Bassin | id | Nom | Âge (Ma) | Hôte visée | Fiabilité |
|---|---|---|---|---|---|
| paris | `par_luxembourg` | Grès de Luxembourg | 201 à 191, Hettangien-Sinémurien | Marnes du Lias | sûr |
| paris | `par_entroques` | Calcaire à entroques | 170 à 168, Bajocien | Calcaires argileux du Bajocien | à vérifier (qualité réservoir) |
| north_sea | `ns_cook` | Grès du Cook | 187 à 180, Pliensbachien-Toarcien | Argilites du Dunlin | sûr |
| north_sea | `ns_johansen` | Grès du Johansen | 195 à 190, Sinémurien | Argilites du Dunlin | sûr |
| north_sea | `ns_westph_ss` | Grès du Westphalien | 315 à 307, Carbonifère supérieur | variante `sud_gaz`, hôte carbonifère | à vérifier (hôte présente ?) |
| permian | `prm_bs_sand` | Grès du Bone Spring | 283 à 273, Leonardien | Calcaires du Bone Spring | sûr |
| gulf_coast | `gc_woodbine` | Grès du Woodbine | 96 à 93, Cénomanien | Marnes du Crétacé | sûr |
| gulf_coast | `gc_tuscaloosa` | Grès du Tuscaloosa | 95 à 90, Cénomanien-Turonien | Marnes du Crétacé | sûr |
| aquitaine | `aq_mano` | Dolomie de Mano | à vérifier | Marnes du Dogger | à vérifier (âge, position) |
| fluvial | `fl_crevasse` | Grès de levée et de crevasse | âge de l'hôte | Argiles de plaine d'inondation | faciès, sûr |
| reef | `rf_oolithe` | Grainstone de haut-fond oolithique | âge de l'hôte | Carbonates de lagon | faciès, sûr |
| génériques | `gen_sec_gres`, `gen_sec_oolithe`, `gen_sec_turb` | Grès fin, Calcaire oolithique, Grès turbiditique | sans âge | toute couche neutre | sûr |

Pour les faciès sans âge propre (fluvial, reef), ne pas mettre d'entrée dans `STRAT_AGE_BY_ID` : le filtre accepte une formation sans âge dans une hôte sans conflit. Vérifier avant tout que l'âge des hôtes (`par_lias_marne`, `par_bajocien`, `ns_dunlin`, `prm_bonespring`, `gc_cret_marl`…) est bien défini dans `STRAT_AGE_BY_ID` ; sinon le signaler.

### 2.7 Affichage et étude par le joueur

Le moteur traite déjà tout horizon `role:'reservoir'` : tableau « Systèmes superposés » après sismique (`systemsHtml`, probabilité estimée et fourchette), log (`wlGrid`), carotte et lame mince par réservoir (V5.269), approfondissement et side-track. À faire :

1. `systemsHtml` : aucune modification attendue. Vérifier qu'un réservoir secondaire y apparaît avec son nom et son âge.
2. Ligne de l'équipe : dans `discoveryLines(b)`, si le log a traversé un réservoir secondaire chargé (`b.systems.some(q=>q.hc && b.horizons[q.ri]?.secRes && q.top < wellTd(b))`), Inès (`'geo'`) le signale une fois, au format des lignes existantes, bilingue : « Le log montre un niveau chargé dans le <nom> vers <top> m, hors de la cible principale. Un side-track pourrait le produire. »
3. Lisibilité : capture du log en 390 px de large sur un puits qui traverse un réservoir secondaire de 15 m. Si le banc n'est pas distinguable à l'œil, passer l'épaisseur minimale à 20 m puis 25 m, et le rapporter.

### 2.8 Sauvegarde

`packBlocks` : ajouter à la clé de référence `'|' + (h.secPart ?? '') + (h.secRes ? 'r' : '')`. Les champs `oi`, `sk`, `secRes`, `secPart` passent par l'étalement `...h` existant. Test aller-retour obligatoire (§2.9).

### 2.9 Nouveau test `tools/tests/reservoirs_secondaires.js`

Gabarit : copier la structure de `tools/tests/systemes_superposes.js` (lancement par `labOptLaunch`, mode `expert`). Assertions :

1. Avec `secres` : au moins une carte sur 10 graines par bassin nommé porte un réservoir secondaire ; 0 à 3 par colonne.
2. Jamais en `hydrogen` ni `helium`.
3. Préréglage Découverte (`menuConfig.mode='decouverte'`) : aucun horizon `secRes`.
4. I2 : pour 3 graines × 4 bassins, profondeur du toit de la roche-mère principale et du socle bloc par bloc, identiques avec `secres` vrai et faux (écart < 0,01 m).
5. I1 : empreinte du système principal identique avec `secres` vrai et faux (même formule de hachage que `systemes_superposes`).
6. I5 : aucune inversion d'âge dans les colonnes qui portent un réservoir secondaire.
7. Bassin nommé : aucun réservoir secondaire au nom générique.
8. Lentilles : sur une carte qui porte un réservoir secondaire, il est d'épaisseur > 1 m sur 25 % à 85 % des blocs.
9. Systèmes : chaque réservoir secondaire a une entrée dans `b.systems`, probabilité entre 0,01 et 0,95.
10. I6 : `packBlocks` puis `unpackBlocks`, horizons et systèmes identiques.
11. Aucune erreur JS, puis la même chose en anglais (aucun reste de français).

### 2.10 Mesures (à rapporter brutes, sans ajuster)

Script de mesure dans le répertoire temporaire, `secres` faux puis vrai, 13 bassins × 24 graines, mode Complet :

- probabilité moyenne du système principal (doit être identique, I1) ;
- nombre moyen de réservoirs secondaires par carte, et part chargée ;
- revenus de fin de partie : `node tools/tests/sim_equilibrage.js` (voir son en-tête pour les arguments) en Complet, avant et après.

Tableau par bassin dans le README. **Si les revenus montent de plus de 10 % dans un bassin : arrêt et rapport à Guy**, aucune correction de probabilité sans son accord.

### 2.11 Clôture

Suite complète. Classer chaque échec selon §0.5. Titre V5.276, README, commit, push.

---

## 3. V5.277 : réservoirs au-dessus du réservoir principal, fuite par faille

### 3.1 Refactorisation préalable (commit séparé, sans changement de comportement)

45 endroits identifient le réservoir principal par `role==='reservoir' && !h.upperSys` (ou `!l.upperSys`). Un réservoir secondaire au-dessus serait pris pour le principal.

1. Compter : `grep -c "role==='reservoir' && !\w*\.upperSys" index.html` (attendu : environ 44 à 45, noter le chiffre exact).
2. Ajouter `function isMainRes(h){ return !!h && h.role==='reservoir' && !h.upperSys && !h.secRes; }` près de `computeSystems`.
3. Remplacer chaque occurrence par `isMainRes(h)` (en gardant le nom de variable d'origine : `h`, `l`, `z`…). Relire chaque remplacement, certains sont dans des `findIndex(l=>…)` et d'autres dans des conditions composées.
4. Recompter : 0 occurrence restante de l'ancien motif, autant d'appels `isMainRes` que d'occurrences notées.
5. Suite complète : **résultat identique** à la fin de V5.276. Commit « refactorisation sans effet ».

### 3.2 Découpe au-dessus

1. Étendre les hôtes candidates de §2.3 aux couches d'indice `p < reservoirIdx` : rôle neutre, jamais la couverture principale (`seal`) ni la couche immédiatement au-dessus du réservoir principal, jamais une couche `upperSys`, jamais une couche au-dessus de `unconf.iu` (série érodée).
2. Indice de discordance : si une hôte découpée a un indice `< unconf.iu`, augmenter `unconf.iu` du nombre de couches ajoutées dans cette hôte. Passer `unconf` à `addSecondaryReservoirs` et le modifier dans la fonction.
3. La pile au-dessus du réservoir principal se construit à partir de son toit (`topOfReservoir - somme des épaisseurs au-dessus`) : somme conservée, donc toits du principal et de la surface inchangés.
4. Vérifier que les boucles des failles aveugles et de l'érosion (vers index.html:3520-3570), qui parcourent `i < reservoirIdx`, gardent les épaisseurs cohérentes : test `couches_sans_vide`, `coupe_fine`, `failles_finies_aveugles`, `blocs_bascules` doivent passer **sans modification**.

### 3.3 Fuite de charge par faille

1. Appel de `computeSystems` (vers index.html:3686) : ajouter `faultThrow` à l'objet `c` (la variable existe dans la boucle des blocs, vers 3467).
2. Dans `computeSystems`, pour `h.secRes` situé au-dessus du réservoir principal (`ri < ri0`) : si la recherche montante s'est arrêtée sur une couverture et que `Math.abs(c.faultThrow) > 20`, prendre la roche-mère du système principal avec `dir:'faille'` et une charge multipliée par `leak = clamp(Math.abs(c.faultThrow)/150, 0, 1) * 0.5`.
3. Texte de `srcDir === 'faille'` partout où `srcDir` est affiché : `TR('par une faille','along a fault')`.
4. Ajouter au test `reservoirs_secondaires` : à réservoir égal, la probabilité d'un secondaire au-dessus est plus haute sur un bloc faillé que sur un bloc non faillé (moyenne sur une carte).
5. Mesures §2.10 refaites, même règle d'arrêt à +10 %.

---

## 4. V5.278 : effets de forage (conception à valider après V5.277)

Le programme de forage existe (pression des pores, loi d'Eaton, tubages, incidents venue, pertes, coincement : vers index.html:5714-5760, fonction de prévision des sections et liste `inc`). Principe : les réservoirs secondaires modifient **localement** les profils, ils n'inventent pas d'incident hors de ce système.

| Effet | Couche | Mécanisme proposé | Information préalable du joueur |
|---|---|---|---|
| Couche dure | secondaire carbonaté ou dolomitique | allonge la durée de la section (vitesse d'avancement réduite) | lithologie annoncée par la sismique ou un puits voisin |
| Pertes de boue | secondaire de porosité > 22 % | abaisse localement la pression de fracturation | porosité estimée au log d'un puits voisin |
| Venue | secondaire chargé et en surpression | ajoute un écart de pression des pores sur son épaisseur | profil de pression prévu, incertitude réduite par la sismique |

Avant de coder V5.278 : présenter à Guy les valeurs chiffrées (surcoût, durée, probabilité d'incident) et une mesure de leur fréquence par partie. Ne rien coder sans sa validation.

---

## 5. Rapport attendu de l'agent à la fin de chaque version

1. Ce qui a été fait, fonction par fonction.
2. Résultat de la suite complète (nombre de tests, liste des échecs et leur classement A, B ou C).
3. Invariants I1 à I6 : vérifiés ou non, avec la preuve (sortie de test).
4. Mesures §2.10 brutes.
5. Écarts au protocole et pourquoi.
