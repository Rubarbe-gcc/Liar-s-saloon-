/**
 * GRAND ÉCRAN — pour l'accueil : où on en est dans une série.
 * `suiteDe` rend l'épisode à reprendre (commencé, pas fini) ou, si on a déjà vu quelque chose, le suivant à voir ;
 * `aujourdhui` compte les épisodes sortis ce jour-là et pas encore vus (badge « Nouveau »).
 */
export function suiteDe(sortis, vus, reprise, nom, jour) {
  const enCours = sortis.find((e) => reprise[e.id] && !vus[e.id]);
  const e = enCours || sortis.find((x) => !vus[x.id]);
  const commence = !!enCours || sortis.some((x) => vus[x.id]);
  return {
    aujourdhui: sortis.filter((x) => x.date === jour && !vus[x.id]).length,
    suite: e && commence ? { id: e.id, texte: nom(e), enCours: !!enCours } : null,
  };
}
