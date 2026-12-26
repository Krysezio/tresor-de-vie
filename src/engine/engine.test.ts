import { describe, expect, it } from 'vitest';
import {
  CARREFOURS, DISCOVERY, applyDecision, chooseObjectives, nextTurn, applyPanic, createGame, emptyDecision, expectedReturn, generateMarket, mirror, netWorth,
  newPotsAt, playOut, potsFor, resolveTurn, score, sellable, type GameConfig,
  EXPERT_REPLACED, MIN_TOURS_IN_RANK, careerActionsFor, financing,
} from './index';

const solo = (mode: 'adulte' | 'enfant', profileId: string, seed = 42, smallKid = false): GameConfig => ({
  mode, seed, smallKid, fairStart: false, players: [{ name: 'A', isBot: false, profileId }],
});

describe('marché', () => {
  it('est déterministe pour un même seed', () => {
    expect(generateMarket(7, 30)).toEqual(generateMarket(7, 30));
    expect(generateMarket(7, 30)).not.toEqual(generateMarket(8, 30));
  });

  it('respecte les enchaînements de régimes', () => {
    for (let seed = 0; seed < 500; seed++) {
      const m = generateMarket(seed, 30);
      for (let t = 1; t < m.length; t++) {
        if (m[t].regime === 'krach') expect(m[t - 1].regime).not.toBe('krach');
        if (m[t].regime === 'rebond') expect(['krach', 'ralentissement']).toContain(m[t - 1].regime);
      }
    }
  });

  it('a des rendements actions moyens proches de 7 %', () => {
    let sum = 0; let n = 0;
    for (let seed = 0; seed < 2000; seed++) {
      for (const y of generateMarket(seed, 30)) {
        const base = { croissance: 18, normal: 9, ralentissement: -5, krach: -30, inflation: -2, rebond: 25 }[y.regime];
        sum += base + y.noise; n++;
      }
    }
    expect(sum / n).toBeGreaterThan(5.5);
    expect(sum / n).toBeLessThan(8.5);
  });

  it('donne au spéculatif une espérance négative', () => {
    expect(expectedReturn('spec')).toBeLessThan(0);
    expect(expectedReturn('actions')).toBeGreaterThan(expectedReturn('livret'));
  });
});

describe('déblocage progressif', () => {
  it('ouvre un placement à la fois chez les petits', () => {
    expect(potsFor('enfant', true, 1)).toEqual(['livret']);
    expect(potsFor('enfant', true, 2)).toEqual(['livret', 'actions']);
    expect(newPotsAt('enfant', true, 4)).toEqual(['immo']);
    expect(potsFor('enfant', false, 8)).toHaveLength(5);
  });

  it('ignore un placement pas encore ouvert', () => {
    const s = createGame(solo('enfant', 'anniversaire', 1, true));
    applyDecision(s, 0, { ...emptyDecision(), invest: { actions: 10 } });
    expect(s.players[0].pots.actions).toBe(0);
  });

  it('a une fiche découverte pour chaque placement', () => {
    for (const k of potsFor('adulte')) {
      expect(DISCOVERY[k].adulte.vrai.length).toBeGreaterThan(5);
      expect(DISCOVERY[k].enfant.quoi.length).toBeGreaterThan(5);
    }
  });
});

describe('liquidité et ventes', () => {
  it('vend un ETF tout de suite, un bien immobilier au tour suivant', () => {
    const s = createGame(solo('adulte', 'rentier', 5));
    const p = s.players[0];
    p.pots.actions = 10000;
    const cash0 = p.cash;
    applyDecision(s, 0, { ...emptyDecision(), sell: { actions: 4000, immo: 50000 } });
    expect(p.cash).toBeCloseTo(cash0 + 4000, 5);
    expect(p.pendingSales[0].amount).toBeCloseTo(50000 * 0.95, 5);
    resolveTurn(s); nextTurn(s);
    expect(s.players[0].current!.saleIn).toBeCloseTo(47500, 5);
  });

  it('paie 70 % tout de suite en réméré et permet de racheter', () => {
    const s = createGame(solo('adulte', 'rentier', 5));
    const p = s.players[0];
    const cash0 = p.cash;
    applyDecision(s, 0, { ...emptyDecision(), remere: { immo: 90000 } });
    expect(p.cash).toBeCloseTo(cash0 + 63000, 5);
    expect(p.remeres).toHaveLength(1);
    resolveTurn(s); nextTurn(s);
    p.cash = 100000;
    applyDecision(s, 0, { ...emptyDecision(), buyback: [0] });
    expect(p.remeres).toHaveLength(0);
    expect(p.pots.immo).toBeGreaterThan(80000);
    expect(p.cash).toBeCloseTo(100000 - 63000 * 1.08, 0);
  });

  it('perd le bien si le réméré n\u2019est pas racheté à temps', () => {
    const s = createGame(solo('adulte', 'rentier', 5));
    applyDecision(s, 0, { ...emptyDecision(), remere: { immo: 90000 } });
    let lost = 0;
    for (let i = 0; i < 5; i++) { resolveTurn(s); nextTurn(s); lost += s.players[0].current!.remereLost; applyDecision(s, 0, emptyDecision()); }
    expect(lost).toBeGreaterThan(0);
    expect(s.players[0].remeres).toHaveLength(0);
  });

  it('range chaque achat immobilier dans le bon type de bien', () => {
    const s = createGame(solo('adulte', 'heritier', 5));
    s.tour = 6;
    const p = s.players[0];
    applyDecision(s, 0, { ...emptyDecision(), invest: { immo: 5000, immoCourt: 10000, immoCom: 10000 } });
    expect(p.pots.immo).toBeCloseTo(4600, 5);
    expect(p.pots.immoCourt).toBeCloseTo(9200, 5);
    expect(p.pots.immoCom).toBeCloseTo(9200, 5);
  });

  it('donne plus de loyer en courte durée et en commercial qu\u2019en longue durée', () => {
    expect(expectedReturn('immoCourt')).toBeGreaterThan(expectedReturn('immo'));
    expect(expectedReturn('immoCom')).toBeGreaterThan(expectedReturn('immo'));
  });
});

describe('métiers et choix de vie', () => {
  it('fait varier le revenu de l\u2019entrepreneur avec la conjoncture, pas celui du salarié', () => {
    const incomes = (profileId: string) => {
      const out: number[] = [];
      const s = createGame(solo('adulte', profileId, 3));
      for (let t = 0; t < 12; t++) {
        out.push(s.players[0].current!.income / s.priceLevel);
        applyDecision(s, 0, emptyDecision()); resolveTurn(s); if (s.phase !== 'over') nextTurn(s);
      }
      const m = out.reduce((a, b) => a + b, 0) / out.length;
      return Math.sqrt(out.reduce((a, b) => a + (b - m) ** 2, 0) / out.length) / m;
    };
    expect(incomes('entrepreneur')).toBeGreaterThan(incomes('salarie') * 3);
  });

  it('propose un carrefour tous les 3 tours et l\u2019orientation à 16 ans', () => {
    const s = createGame(solo('enfant', 'econome', 8));
    const seen: (string | undefined)[] = [];
    for (let t = 0; t < 14; t++) {
      seen.push(s.players[0].current!.carrefour?.id);
      applyDecision(s, 0, emptyDecision()); resolveTurn(s); nextTurn(s);
    }
    expect(seen[8]).toBe('orientation');
    expect(seen[2]).toBeDefined();
    expect(seen[0]).toBeUndefined();
  });

  it('un enfant augmente les dépenses et le bonheur', () => {
    const s = createGame(solo('adulte', 'salarie', 4));
    const p = s.players[0];
    p.current!.carrefour = CARREFOURS.find((c) => c.id === 'enfant')!;
    const b0 = p.bonheur;
    applyDecision(s, 0, { ...emptyDecision(), carrefourChoice: 0 });
    expect(p.children).toBe(1);
    expect(p.bonheur).toBe(b0 + 8);
    resolveTurn(s); nextTurn(s);
    expect(s.players[0].current!.expenses).toBeGreaterThan(24500 + 3000);
  });

  it('laisse le joueur choisir ses objectifs', () => {
    const s = createGame(solo('adulte', 'salarie', 4));
    chooseObjectives(s, 0, ['van', 'etudes', 'transmettre']);
    expect(s.players[0].objectives.map((o) => o.id)).toEqual(['van', 'etudes', 'transmettre']);
  });
});

describe('partie', () => {
  it('est entièrement rejouable', () => {
    const cfg: GameConfig = { mode: 'adulte', seed: 99, fairStart: false, players: [
      { name: 'A', isBot: true, strategy: 'equilibre' }, { name: 'B', isBot: true, strategy: 'actions' },
    ] };
    const a = playOut(cfg); const b = playOut(cfg);
    expect(a.players.map(netWorth)).toEqual(b.players.map(netWorth));
    expect(a.tour).toBe(30);
  });

  it('tire trois objectifs, un par horizon', () => {
    const s = createGame(solo('adulte', 'salarie'));
    const tours = s.players[0].objectives.map((o) => o.tour);
    expect(tours).toHaveLength(3);
    expect(tours[2]).toBe(30);
  });

  it('prélève 8 % de frais à l\u2019achat immobilier', () => {
    const s = createGame(solo('adulte', 'heritier'));
    const p = s.players[0];
    const cash = p.cash;
    applyDecision(s, 0, { ...emptyDecision(), invest: { immo: 10000 } });
    expect(p.pots.immo).toBeCloseTo(9200, 5);
    expect(p.cash).toBeCloseTo(cash - 10000, 5);
  });

  it('bloque le private equity pendant 5 tours en adulte', () => {
    const g = createGame(solo('adulte', 'heritier'));
    g.tour = 5; // le private equity s'ouvre au tour 5
    applyDecision(g, 0, { ...emptyDecision(), invest: { pe: 5000 } });
    expect(g.players[0].pots.pe).toBeGreaterThan(0);
    expect(sellable(g, g.players[0], 'pe')).toBe(0);
  });

  it('force une vente quand une dépense dépasse la trésorerie', () => {
    let found = false;
    for (let seed = 0; seed < 300 && !found; seed++) {
      const s = createGame(solo('adulte', 'batisseur', seed));
      const log = s.players[0].current!;
      if (log.vie?.effect.type === 'depense' && log.forcedSale === 0 && s.players[0].cash < 0) throw new Error('trésorerie négative');
      if (log.forcedSale > 0 || s.players[0].debts.some((d) => d.label.includes('dépannage'))) found = true;
    }
    expect(found).toBe(true);
  });

  it('le bouton panique transfère actions et spéculatif vers le livret', () => {
    const s = createGame(solo('adulte', 'heritier'));
    s.tour = 7;
    applyDecision(s, 0, { ...emptyDecision(), invest: { actions: 10000, spec: 2000 } });
    resolveTurn(s);
    const p = s.players[0];
    const before = p.pots.actions + p.pots.spec + p.pots.livret;
    applyPanic(s, 0);
    expect(p.pots.actions).toBe(0);
    expect(p.pots.livret).toBeCloseTo(before, 5);
  });

  it('calcule le score selon la formule du GDD', () => {
    const s = playOut({ mode: 'adulte', seed: 5, fairStart: true, players: [{ name: 'A', isBot: true, strategy: 'equilibre' }] });
    const sc = score(s, s.players[0]);
    const expected = Math.max(0, Math.round((sc.objectivePoints + sc.liberte + sc.bonheurPoints) * sc.multiplier * sc.bonheurFactor - sc.stressPenalty));
    expect(sc.total).toBe(expected);
  });

  it('le mode Miroir rejoue le même destin', () => {
    const a = mirror('enfant', 12, 0, 'econome', 'livret');
    const b = mirror('enfant', 12, 0, 'econome', 'livret');
    const c = mirror('enfant', 12, 0, 'econome', 'actions');
    expect(a.netWorth).toBe(b.netWorth);
    expect(c.netWorth).not.toBe(a.netWorth);
  });
});

describe('mode expert', () => {
  const expertGame = (seed = 5) => createGame({ mode: 'adulte', expert: true, seed, fairStart: true, players: [{ name: 'A', isBot: false, profileId: 'salarie' }] });

  it('propose 3 entreprises de secteurs différents à chaque tour', () => {
    const s = expertGame();
    const offers = s.players[0].current!.offers!;
    expect(offers).toHaveLength(3);
    expect(new Set(offers.map((o) => o.sector)).size).toBe(3);
  });

  it('racheter une entreprise fait de toi un entrepreneur sans salaire fixe', () => {
    const s = expertGame();
    const p = s.players[0];
    p.cash = 500000;
    applyDecision(s, 0, { ...emptyDecision(), buy: { offer: 0, caution: false, self: true } });
    expect(p.companies).toHaveLength(1);
    expect(p.career).toBe('entrepreneur');
    const f = financing(p.current!.offers![0], false);
    expect(p.cash).toBeCloseTo(500000 - f.apport, 0);
    resolveTurn(s); nextTurn(s);
    // Le revenu vient désormais de la société (salaire de dirigeant + dividendes), pas du salaire de base
    expect(p.companies[0].lastResult).not.toBe(0);
    const c = p.companies[0];
    if (c.lastResult > 0) expect(c.lastSalary).toBeCloseTo(c.lastResult * 0.45, 0);
    expect(p.current!.income).toBeGreaterThanOrEqual(c.lastSalary + c.lastDividend - 100);
  });

  it('refuse un rachat sans l\u2019apport nécessaire', () => {
    const s = expertGame();
    s.players[0].cash = 1000;
    applyDecision(s, 0, { ...emptyDecision(), buy: { offer: 0, caution: true, self: true } });
    expect(s.players[0].companies).toHaveLength(0);
    expect(s.players[0].career).toBe('salarie');
  });

  it('la caution augmente le prêt et réduit l\u2019apport', () => {
    const o = { sector: 'btp' as const, name: 'X', ebe: 200000, price: 600000 };
    expect(financing(o, true).apport).toBeLessThan(financing(o, false).apport);
  });

  it('une faillite avec caution laisse une dette personnelle et ramène au salariat', () => {
    const s = expertGame(11);
    const p = s.players[0];
    p.cash = 500000;
    applyDecision(s, 0, { ...emptyDecision(), buy: { offer: 0, caution: true, self: true } });
    p.companies[0].cash = -1e6; p.companies[0].red = 1;
    resolveTurn(s); nextTurn(s);
    expect(p.companies).toHaveLength(0);
    expect(p.current!.bankrupt).toHaveLength(1);
    expect(p.debts.some((d) => d.label.startsWith('Caution'))).toBe(true);
    expect(p.career).toBe('salarie');
  });

  it('sans caution, la faillite ne touche pas le patrimoine personnel', () => {
    const s = expertGame(11);
    const p = s.players[0];
    p.cash = 500000;
    applyDecision(s, 0, { ...emptyDecision(), buy: { offer: 0, caution: false, self: true } });
    p.companies[0].cash = -1e6; p.companies[0].red = 1;
    resolveTurn(s); nextTurn(s);
    expect(p.debts.some((d) => d.label.startsWith('Caution'))).toBe(false);
  });

  it('une formation coûte et fait progresser une compétence', () => {
    const s = expertGame();
    const p = s.players[0];
    p.cash = 10000;
    const before = p.skills.mgmt;
    applyDecision(s, 0, { ...emptyDecision(), careerAction: { kind: 'formation', skill: 'mgmt' } });
    expect(p.skills.mgmt).toBe(before + 1);
    expect(p.cash).toBeLessThan(10000);
  });

  it('il faut attendre avant de postuler plus haut', () => {
    const s = expertGame();
    const p = s.players[0];
    expect(careerActionsFor(p, s.tour)).not.toContain('postuler');
    expect(careerActionsFor(p, s.tour + MIN_TOURS_IN_RANK)).toContain('postuler');
  });

  it('les sociétés comptent dans le patrimoine', () => {
    const s = expertGame();
    const p = s.players[0];
    p.cash = 500000;
    applyDecision(s, 0, { ...emptyDecision(), buy: { offer: 1, caution: false, self: true } });
    expect(p.business).toBeGreaterThan(0);
    expect(netWorth(p)).toBeGreaterThan(p.cash);
  });

  it('les carrefours de carrière classiques disparaissent en mode expert', () => {
    for (let seed = 0; seed < 60; seed++) {
      const s = expertGame(seed);
      for (let i = 0; i < 29 && s.phase !== 'over'; i++) {
        expect(EXPERT_REPLACED).not.toContain(s.players[0].current!.carrefour?.id);
        applyDecision(s, 0, { ...emptyDecision(), carrefourChoice: 0 });
        resolveTurn(s); if ((s.phase as string) !== 'over') nextTurn(s);
      }
    }
  });
});
