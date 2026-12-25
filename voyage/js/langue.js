// Textes du voyage en anglais (en.html). En français, le texte passe tel quel.
export const EN=document.documentElement.lang==='en';
const D={
'Application web':'Web app','Confidentiel, en développement':'Confidential, in development','Application iPhone, en bêta':'iPhone app, in beta','Sur l’App Store':'On the App Store','Produit SaaS, IA':'SaaS product, AI',
'Ta veille d’offres d’emploi : tu déposes ton CV, tu pointes tes zones, et la recherche tourne toute seule.':'A job watch that runs by itself: drop your CV, pick your areas, and it keeps searching for you.',
'La chasse aux montres anciennes : un modèle, sa fourchette de prix et les annonces qui valent le coup.':'A vintage watch hunter: one model, its price range and the listings worth a look.',
'Un produit que je construis en ce moment. Je ne peux pas encore tout montrer.':'A product I am building right now. I can’t show everything yet.',
'Tes envies de vie dans une liste, et un coup de pouce pour les réaliser une par une.':'The things you want to do in life, in one list, with a nudge to get them done one by one.',
'Le suivi de muscu entre potes : séances, records et nutrition.':'Gym tracking with friends: workouts, records and nutrition.',
'Équipe de 6, 2022':'Team of 6, 2022','Équipe de 6, 2023':'Team of 6, 2023','Créé en 3 jours, 2024':'Made in 3 days, 2024','Créé en 4 jours, 2025':'Made in 4 days, 2025','Concours de création, 2025':'Game jam, 2025','Projet perso, en cours':'Side project, ongoing',
'Un jeu de combat sombre et celtique, réalisé en 6 mois. J’y écris l’histoire et je conçois les effets visuels et l’interface.':'A dark Celtic action game, made in 6 months. I wrote the story and designed the visual effects and the interface.',
'Un jeu d’exploration et de stratégie en 3D, livré en 6 mois. Je pilote le planning et je fais les effets visuels.':'A 3D exploration and strategy game, delivered in 6 months. I ran the schedule and made the visual effects.',
'Un système solaire qui joue de la musique. Top 7 % en style sur 7 516 jeux.':'A solar system that plays music. Top 7% for style out of 7,516 games.',
'Un jeu de réflexion et de tir où tu coopères avec tes tentatives précédentes. Top 4 % en plaisir de jeu sur 9 515 jeux.':'A puzzle shooter where you team up with your previous attempts. Top 4% for enjoyment out of 9,515 games.',
'Une enquête autour d’un masque mystérieux, sur les îles Kurgoz. Je m’occupe des effets visuels.':'An investigation around a mysterious mask, on the Kurgoz Islands. I make the visual effects.',
'Accueil':'Welcome','Stands':'Stands','Badges et vestiaire':'Badges and cloakroom','Conférences':'Talks','Dans la grande salle':'In the main hall','Les partenaires':'Partners',
'Pause':'Pause','Reprendre':'Resume','Le train arrive en gare':'The train is pulling in','Prochain arrêt : Nancy':'Next stop: Nancy'};
export const t=s=>EN?D[s]??(console.warn('sans traduction',s),s):s;
export const page=h=>EN?h.replace(/\.html/,'-en.html'):h;
