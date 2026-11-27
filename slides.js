// Diapos du lecteur « vidéo » : [kicker, titre (<em> = accent), chapô, [[étiquette, texte], …]]
const SLIDES = [
 ['Carnet d\'exposition du sapeur-pompier', 'Carnet <em>Feu</em>', 'Le feu passe, le carnet reste. Gratuit, sans compte, local.'],
 ['01 · Le constat', 'L\'exposition est <em>cancérogène</em>', 'Groupe 1 du CIRC (Monographie 132, 2022). La circulaire DGSCGC du 14 janvier 2025 demande une traçabilité individuelle.'],
 ['01 · Le constat', 'Dans dix ans, <em>qui s\'en souviendra ?</em>', 'Combien de feux ? Sous ARI ? Combien de temps ? Qu\'est-ce qui brûlait ? Le carnet garde la réponse, le soir même.'],
 ['En bref', 'Un carnet <em>personnel</em>', '', [['Gratuit', 'Sans compte ni pub'], ['Local', 'Chiffré sur l\'appareil'], ['Adossé', 'Au guide national fumées']]],
 ['02 · Déclarer', 'Un appui. <em>L\'instant est gardé.</em>', 'Au retour : « J\'ai été exposé ». La fiche existe aussitôt ; le détail se complète plus tard.'],
 ['02 · Déclarer', 'Trois <em>portes</em>', '', [['Intervention', 'Feu, secours…'], ['Formation', 'Caisson, maison à feu'], ['Hors intervention', 'Atelier, cuisine…']]],
 ['02 · Déclarer', 'Six natures. <em>Pas que la fumée.</em>', 'Fumées, amiante, agents chimiques, radiologique, risque biologique, choc psychologique.'],
 ['02 · Déclarer', 'Ce qui brûlait dit <em>ce qu\'on a respiré</em>', 'Seize familles de matériaux. Une aide à la mémoire, pas une analyse.'],
 ['02 · Déclarer', 'Intensité. Durée. <em>Protection.</em>', '', [['Intensité', 'Faible, modérée, forte'], ['Durée', 'Temps dans l\'ambiance'], ['Protection', 'De l\'ARI à « aucune »']]],
 ['02 · Déclarer', 'Le feu s\'éteint. <em>L\'exposition continue.</em>', 'Tenue souillée, peau, chaleur, trajet en cabine, gestes de décontamination.'],
 ['02 · Déclarer', 'Ressenti. <em>Sans diagnostic.</em>', 'Symptômes déclarés, jamais interprétés : le carnet ne donne aucun avis médical.'],
 ['03 · Formation', 'Le caisson <em>aussi</em>', 'Chaque passage est déclaré avec sa fonction, sa durée, son intensité.'],
 ['04 · Restituer', 'Une carrière, <em>lisible d\'un regard</em>', '', [['Relevé', 'Année ou carrière'], ['CSV', 'Lisible par tout tableur'], ['PDF', 'Impression directe']]],
 ['05 · Protéger', 'Personne d\'autre <em>ne lit ce carnet</em>', 'Chiffrement AES-256 par code. Aucune requête réseau : le navigateur l\'interdit.'],
 ['05 · Protéger', 'Ce qu\'il <em>ne fait pas</em>', 'Ne remplace pas le relevé réglementaire. Ne pose aucun diagnostic. Ne transmet rien. Ne contrôle personne.'],
 ['Commencer', 'Le meilleur moment : <em>le prochain retour</em>', 'Ajoute le carnet à l\'écran d\'accueil, puis touche « J\'ai été exposé ».']
];
