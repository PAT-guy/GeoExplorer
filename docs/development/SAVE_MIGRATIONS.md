V5.283 écrit le format 3 avec horizons compactés et dictionnaire hzRefs.
L1 — migration en mémoire de la seule pression secondaire correspondant à la formule défectueuse. Cumuls conservés.
L6 — compression avant application, écriture unique après rendu, restauration du modèle si erreur. Quota simulé validé, erreur de rendu persistante non couverte.

## Registre par phase (format 4)

Les formats 1 à 3 restent lisibles. À la reprise, le cumul antérieur du puits est copié dans priorUndivided et conservé dans son périmètre historique. Lorsque plusieurs composants sans phase sont associés à un ancien side-track, leur débit économique peut rester en service et est suivi dans legacyEquivalent. Les nouvelles complétions identifiées alimentent les registres huile en bbl et gaz en Mcf. Les composants anciens sont conservés avec leurs courbes de déclin. Ni leur phase ni leur part du stock par horizon ne sont déduites d’un prix de vente. La migration s’applique à l’état préparé avant installation et conserve un registre déjà présent.

Les nouvelles écritures contiennent des séries compactes. Le registre par puits porte des lignes [mois, barils, Mcf]. Chaque complétion porte des lignes [mois, volume dans l’unité de sa phase]. Un mois sans extraction n’ajoute pas de ligne. Les sauvegardes de format 4 déjà écrites conservent leurs cumuls, et leur série commence au premier mois observé après cette mise à jour.
