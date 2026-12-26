import type { GameState, Player, TurnLog } from './types';

export function fmt(state: GameState, x: number): string {
  const n = Math.round(x);
  const s = Math.abs(n).toLocaleString('fr-FR');
  const sign = n < 0 ? '−' : '';
  return state.config.mode === 'enfant' ? `${sign}${s} pièce${Math.abs(n) > 1 ? 's' : ''}` : `${sign}${s} €`;
}

/** La phrase « Pourquoi ? » de fin de tour : l'événement le plus instructif pour ce joueur. */
export function explainTurn(state: GameState, p: Player, log: TurnLog): string {
  const kid = state.config.mode === 'enfant';
  const m = state.market[log.tour - 1];
  const prev = log.tour > 1 ? state.market[log.tour - 2] : null;
  const r = log.portfolioReturn;

  for (const { objective, result } of log.objectivesDue) {
    if (result.done) {
      return kid
        ? `Bravo, objectif atteint : « ${objective.label} ». Avoir mis de côté à l\u2019avance t\u2019a permis de payer sans souci.`
        : `Objectif atteint : « ${objective.label} ». Préparer une dépense des années à l\u2019avance évite de vendre dans l\u2019urgence.`;
    }
    return kid
      ? `Objectif manqué : « ${objective.label} ». Il te manquait des pièces disponibles au bon moment.`
      : `Objectif manqué : « ${objective.label} ». Ce qui compte, ce n\u2019est pas seulement combien tu as, mais ce qui est disponible à la date voulue.`;
  }
  // Mode expert
  if (log.bankrupt?.length) {
    const b = log.bankrupt[0];
    return b.caution
      ? `Faillite de ${b.name}. Tu t’étais porté caution : la dette de la société devient la tienne. La caution permet d’acheter plus gros avec moins d’apport, mais transforme une faillite d’entreprise en dette personnelle.`
      : `Faillite de ${b.name}. Sans caution, tu perds ton apport mais rien de plus : c’est la limite de responsabilité d’une société.`;
  }
  if (log.bought) {
    return `Tu as racheté ${log.bought}. Le crédit sera remboursé par l’entreprise elle-même pendant 7 ans : c’est l’effet de levier. Les deux premières années sont les plus risquées, garde de la trésorerie pour la renflouer.`;
  }
  const cr = log.careerResult;
  if (cr && cr.action.kind === 'postuler') {
    return cr.ok
      ? 'Promotion obtenue ! Tes compétences ont payé : ton salaire augmente pour toutes les années à venir. Se former est souvent le meilleur placement en début de carrière.'
      : 'Candidature refusée : il te manquait des compétences. Une formation de plus et tu auras de meilleures chances l’an prochain.';
  }
  if (cr && cr.action.kind === 'concours') {
    return cr.ok
      ? 'Concours réussi : te voilà fonctionnaire. Salaire un peu plus bas, mais aucun licenciement possible, même en crise.'
      : 'Concours raté. Les compétences en finance et en technique augmentent tes chances.';
  }
  const boom = p.companies.find((c) => c.boom);
  if (boom) return `${boom.name} décolle : son résultat grimpe durablement de 30 %, et sa valeur avec. C’est le potentiel d’un entrepreneur, qu’aucun salaire n’offre.`;
  const shock = p.companies.find((c) => c.shock);
  if (shock) return `Coup dur chez ${shock.name} : l’année est en perte. La trésorerie de la société amortit le choc ; si elle passe dans le rouge deux ans de suite, c’est la faillite.`;
  if (log.remereLost > 0) {
    return 'Tu n\u2019as pas racheté ton bien vendu à réméré avant la date limite : il appartient maintenant à l\u2019acheteur. Le réméré dépanne vite, mais coûte cher si on ne peut pas racheter.';
  }
  if (log.saleIn > 0) {
    return kid
      ? `Ta maison est vendue : ${fmt(state, log.saleIn)} arrivent enfin. Une maison se vend lentement : il faut s\u2019y prendre à l\u2019avance.`
      : `L\u2019argent de ta vente immobilière arrive : ${fmt(state, log.saleIn)}. L\u2019immobilier ne se vend pas du jour au lendemain : anticipe tes besoins d\u2019argent.`;
  }
  if (log.forcedSale > 0) {
    return kid
      ? `Tu as dû vendre ${fmt(state, log.forcedSale)} de placements pour payer « ${log.vie?.title} ». Garde toujours quelques pièces dans ta Tirelire.`
      : `Tu as dû vendre ${fmt(state, log.forcedSale)} de placements, avec des frais, pour payer « ${log.vie?.title} ». Une épargne de précaution de 3 à 6 mois de dépenses évite ça.`;
  }
  if (p.panicTour !== undefined && log.tour - p.panicTour <= 2 && log.tour !== p.panicTour && m.regime === 'rebond') {
    return kid
      ? 'Le Verger repousse… mais tu avais tout vendu pendant la tempête. Ceux qui ont attendu ont tout récupéré.'
      : 'Le marché rebondit, mais tu avais vendu pendant le krach : la perte est devenue définitive. Ceux qui ont tenu récupèrent.';
  }
  if (m.regime === 'krach' && r !== null) {
    return kid
      ? `La tempête a fait perdre ${Math.abs(Math.round(r))} % à tes placements. Tant que tu ne vends pas, ce n\u2019est pas perdu : les arbres repoussent.`
      : `Ton portefeuille perd ${Math.abs(Math.round(r))} %. Une perte n\u2019est définitive que si tu vends : les krachs passés ont tous été rattrapés en quelques années.`;
  }
  if (m.regime === 'rebond' && prev?.regime === 'krach' && r !== null && r > 0) {
    return kid
      ? `Après la tempête, ton Verger repart : + ${Math.round(r)} %. Avoir attendu a payé.`
      : `Rebond : + ${Math.round(r)} %. Rester investi pendant le krach est exactement ce qui a payé.`;
  }
  if (log.incomeNote === 'bust') {
    return p.career === 'entrepreneur'
      ? 'Mauvaise année pour ton entreprise : ton revenu a fondu. C\u2019est le revers d\u2019un revenu variable : un entrepreneur garde 6 à 12 mois de dépenses de côté.'
      : 'Moins de missions cette année : ton revenu d\u2019indépendant baisse. Une réserve plus grosse qu\u2019un salarié t\u2019évite de vendre au mauvais moment.';
  }
  if (log.incomeNote === 'protected') {
    return 'Des licenciements dans ton secteur, mais ton poste de fonctionnaire est garanti : c\u2019est la contrepartie d\u2019un salaire un peu plus bas.';
  }
  if (log.incomeNote === 'boom' && p.career === 'entrepreneur') {
    return 'Excellente année pour ton entreprise : ton revenu s\u2019envole. Placer une partie de ce surplus, c\u2019est préparer les années difficiles.';
  }
  if (log.carrefour && log.carrefourChoice !== undefined && log.carrefour.options[log.carrefourChoice]?.effect.child) {
    return kid ? 'Bienvenue au bébé !' : 'Un enfant arrive : plus de bonheur, mais aussi 3 500 € de dépenses par an. Ton budget doit suivre pendant de longues années.';
  }
  if (log.burnout) {
    return kid
      ? 'Tu t\u2019es trop privé : tu es fatigué et ton argent de poche baisse. Se faire plaisir de temps en temps compte aussi.'
      : 'Épuisement : à force de tout épargner, ton revenu baisse de 10 %. Épargner n\u2019est pas se priver de tout.';
  }
  if (m.regime === 'inflation' && p.pots.livret > p.pots.actions + p.pots.immo) {
    return kid
      ? 'Tout est devenu plus cher, mais ta Tirelire a très peu grossi : tes pièces achètent moins de choses qu\u2019avant.'
      : 'Inflation à 6 % : ton livret ne suit pas. L\u2019argent qui dort perd du pouvoir d\u2019achat.';
  }
  if (log.tentationAccepted && log.tentation) {
    return kid
      ? `Tu t\u2019es offert « ${log.tentation.title} » : ça rend heureux. Le tout est de garder l\u2019équilibre.`
      : `Tu t\u2019es offert « ${log.tentation.title} ». Se faire plaisir fait partie du jeu ; l\u2019enjeu est la proportion.`;
  }
  if (log.gain > 0 && r !== null) {
    return kid
      ? `Tes placements t\u2019ont rapporté ${fmt(state, log.gain)} sans rien faire. Plus ils sont gros, plus ils poussent vite.`
      : `Tes placements ont rapporté ${fmt(state, log.gain)} cette année, sans effort de ta part : c\u2019est l\u2019effet des intérêts composés.`;
  }
  if (r === null || p.pots.livret + p.pots.actions + p.pots.immo < 1) {
    return kid
      ? 'Tes pièces dorment pour l\u2019instant. Mets-en dans un pot pour qu\u2019elles poussent.'
      : 'Ton argent n\u2019est pas encore placé : chaque année qui passe est une année de croissance perdue.';
  }
  return kid
    ? 'Une saison sans grand changement pour tes placements.'
    : 'Une année calme pour ton portefeuille.';
}
