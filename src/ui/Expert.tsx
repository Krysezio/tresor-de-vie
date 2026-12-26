import { useEffect, useMemo, useState } from 'react';
import {
  CAREERS, CONCOURS_COST, FORMATION_COST, MIN_TOURS_IN_RANK, RANKS, SECTORS, SHOCK_RESULT, SKILLS, careerActionsFor, careerChance,
  careerLabel, companyEquity, liquidAssets, companySaleNet, expectedSalary, financing, maxSelf, normalEbe,
  type CareerAction, type Decision, type GameState, type Player, type SkillId,
} from '../engine';
import { money } from './shared';

export type ExpertPlan = Pick<Decision, 'careerAction' | 'buy' | 'sellCompanies' | 'inject' | 'manage'> & { cost: number };
export const emptyExpertPlan: ExpertPlan = { cost: 0 };

const pctOf = (x: number) => `${Math.round(x * 100)}\u00a0%`;
const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

function SkillBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="skill">
      <span className="small">{label}</span>
      <span className="dots" aria-label={`${label} : ${value.toFixed(1)} sur 5`}>
        {[1, 2, 3, 4, 5].map((i) => <i key={i} className={value >= i ? 'on' : value > i - 1 ? 'half' : ''} />)}
      </span>
    </div>
  );
}

/** Mode expert : carrière, entreprises détenues, entreprises à reprendre. */
export function ExpertPanel({ state, p, onPlan }: { state: GameState; p: Player; onPlan: (x: ExpertPlan) => void }) {
  const t = state.tour;
  const log = p.current!;
  const price = state.priceLevel;
  const offers = log.offers ?? [];
  const isEmployee = p.career === 'salarie' || p.career === 'fonctionnaire';
  const actions = careerActionsFor(p, t);

  const [career, setCareer] = useState<CareerAction | null>(null);
  const [buy, setBuy] = useState<number | null>(null);
  const [caution, setCaution] = useState<Record<number, boolean>>({});
  const [self, setSelf] = useState(true);
  const [sell, setSell] = useState<string[]>([]);
  const [inject, setInject] = useState<Record<string, number>>({});
  const [manage, setManage] = useState<Record<string, boolean>>({});

  const selfOf = (id: string) => manage[id] ?? p.companies.find((c) => c.id === id)!.self;
  const selfCount = p.companies.filter((c) => !sell.includes(c.id) && selfOf(c.id)).length;
  const cap = maxSelf(p);

  const plan = useMemo<ExpertPlan>(() => {
    let cost = 0;
    if (career?.kind === 'formation') cost += FORMATION_COST * price;
    if (career?.kind === 'concours') cost += CONCOURS_COST * price;
    if (buy !== null) cost += financing(offers[buy], !!caution[buy]).apport;
    for (const v of Object.values(inject)) cost += v;
    for (const id of sell) cost -= companySaleNet(state, p.companies.find((c) => c.id === id)!);
    return {
      cost,
      careerAction: career ?? undefined,
      buy: buy !== null ? { offer: buy, caution: !!caution[buy], self: self && selfCount < cap } : undefined,
      sellCompanies: sell.length ? sell : undefined,
      inject: Object.keys(inject).length ? inject : undefined,
      manage: Object.keys(manage).length ? manage : undefined,
    };
  }, [career, buy, caution, self, sell, inject, manage, offers, price, state, p, selfCount, cap]);
  useEffect(() => { onPlan(plan); }, [plan, onPlan]);

  const toggleCareer = (a: CareerAction) => setCareer((c) => (c && c.kind === a.kind && (c.kind !== 'formation' || (a.kind === 'formation' && c.skill === a.skill)) ? null : a));
  const next = RANKS[p.rank + 1];
  const waitTours = MIN_TOURS_IN_RANK - (t - p.rankSince);
  const isSel = (k: CareerAction['kind'], skill?: SkillId) => career?.kind === k && (k !== 'formation' || (career.kind === 'formation' && career.skill === skill));

  return (
    <>
      <section className="panel expert">
        <div className="row between">
          <h2>Ma carrière</h2>
          <span className="tag">{careerLabel(p.career, p.rank)}</span>
        </div>
        <div className="skills">
          {SKILL_IDS.map((k) => <SkillBar key={k} label={SKILLS[k]} value={p.skills[k]} />)}
        </div>
        <p className="small muted">
          {isEmployee
            ? `Ton travail te fait progresser un peu chaque année. Salaire actuel : ×${RANKS[p.rank].mult.toFixed(2).replace('.', ',')} grâce à ton échelon.`
            : p.career === 'entrepreneur'
              ? `Pas de salaire fixe : tu vis de tes entreprises. Diriger toi-même fait progresser management, commercial et finance. Tu peux diriger ${cap} entreprise${cap > 1 ? 's' : ''} toi-même (plus avec du management).`
              : 'Ton métier te fait progresser un peu chaque année.'}
        </p>
        <h3>Une action de carrière cette année (facultatif)</h3>
        <div className="options">
          <div className="option static">
            <strong>Me former</strong>
            <span className="small">+1 dans une compétence, −1 bonheur (soirées et week-ends).</span>
            <div className="row wrap">
              {SKILL_IDS.map((k) => (
                <button key={k} className={isSel('formation', k) ? 'selected' : ''} disabled={p.skills[k] >= 5} aria-pressed={isSel('formation', k)}
                  onClick={() => toggleCareer({ kind: 'formation', skill: k })}>{SKILLS[k]}</button>
              ))}
            </div>
            <span className="cost num">Coût : {money(state, FORMATION_COST * price)}</span>
          </div>
          {isEmployee && next && (
            <button className={`option ${isSel('postuler') ? 'selected' : ''}`} disabled={!actions.includes('postuler')} aria-pressed={isSel('postuler')}
              onClick={() => toggleCareer({ kind: 'postuler' })}>
              <strong>Postuler : {next.label}</strong>
              <span className="small">Salaire ×{next.mult.toFixed(2).replace('.', ',')}{next.bonheur < 0 ? ', plus de stress' : ''}. Il faut du {SKILLS[next.need!.skill].toLowerCase()} (niveau {String(next.need!.level).replace('.', ',')}). Un refus coûte 2 points de bonheur.</span>
              <span className="cost num">{actions.includes('postuler') ? `Chance de réussite : ${pctOf(careerChance(p, { kind: 'postuler' }))}` : `Possible dans ${waitTours} an${waitTours > 1 ? 's' : ''}`}</span>
            </button>
          )}
          {actions.includes('concours') && (
            <button className={`option ${isSel('concours') ? 'selected' : ''}`} aria-pressed={isSel('concours')} onClick={() => toggleCareer({ kind: 'concours' })}>
              <strong>Passer un concours de la fonction publique</strong>
              <span className="small">Emploi protégé des crises, salaire ×{CAREERS.fonctionnaire.incomeMult.toFixed(1).replace('.', ',')}, plus serein. La finance et la technique aident.</span>
              <span className="cost num">Chance : {pctOf(careerChance(p, { kind: 'concours' }))} · inscription {money(state, CONCOURS_COST * price)}</span>
            </button>
          )}
          {actions.includes('salariat') && (
            <button className={`option ${isSel('salariat') ? 'selected' : ''}`} aria-pressed={isSel('salariat')} onClick={() => toggleCareer({ kind: 'salariat' })}>
              <strong>Retrouver un emploi salarié</strong>
              <span className="small">Sans entreprise, tu n'as aucun revenu. Retour au salariat, au premier ou deuxième échelon.</span>
            </button>
          )}
        </div>
      </section>

      {p.companies.length > 0 && (
        <section className="panel expert">
          <h2>Mes entreprises</h2>
          <div className="companies">
            {p.companies.map((c) => {
              const sec = SECTORS[c.sector];
              const selling = sell.includes(c.id);
              const net = companySaleNet(state, c);
              const me = selfOf(c.id);
              const maxInject = Math.max(0, Math.floor(p.cash));
              return (
                <div key={c.id} className={`card company ${c.red > 0 ? 'bad' : c.boom ? 'good' : ''} ${selling ? 'selling' : ''}`}>
                  <div className="row between">
                    <div><h3>{c.name}</h3><span className="small muted">{sec.label} · depuis {t - c.since} an{t - c.since > 1 ? 's' : ''}{c.caution ? ' · tu t\u2019es porté caution' : ''}</span></div>
                    <span className="num strong">{money(state, companyEquity(state, c))}</span>
                  </div>
                  {c.shock && <p className="small loss">Coup dur cette année : la société a perdu de l'argent.</p>}
                  {c.boom && <p className="small gain">Décollage : un gros contrat, le résultat grimpe durablement de 30 %.</p>}
                  {c.red > 0 && <p className="small loss"><strong>Trésorerie dans le rouge. Si elle l'est encore l'an prochain, c'est la faillite{c.caution ? ' et la banque se retournera contre toi' : ''}. Renfloue-la ou cède-la.</strong></p>}
                  <div className="ledger num small">
                    <span>Résultat de l'année</span><span className={c.lastResult < 0 ? 'neg' : ''}>{money(state, c.lastResult)}</span>
                    <span>{me ? 'Ton salaire de dirigeant' : 'Salaire du gérant'}</span><span>{money(state, me ? c.lastSalary : Math.max(0, c.lastResult) * 0.45)}</span>
                    <span>Dividendes reçus (après impôt)</span><span>{money(state, c.lastDividend)}</span>
                    <span>Trésorerie de la société</span><span className={c.cash < 0 ? 'neg' : ''}>{money(state, c.cash)}</span>
                    <span>Crédit restant</span><span>{money(state, c.debt)}</span>
                    <span>Résultat normal</span><span>{money(state, normalEbe(c, t, price))}</span>
                  </div>
                  <div className="row wrap">
                    <button className={me ? 'selected' : ''} disabled={!me && selfCount >= cap} onClick={() => setManage((m) => ({ ...m, [c.id]: true }))}>Je dirige</button>
                    <button className={!me ? 'selected' : ''} onClick={() => setManage((m) => ({ ...m, [c.id]: false }))}>Un gérant dirige</button>
                    <button className={selling ? 'selected' : ''} onClick={() => setSell((s) => (selling ? s.filter((x) => x !== c.id) : [...s, c.id]))}>
                      {selling ? 'Cession prévue' : 'Céder'} ({money(state, net)})
                    </button>
                  </div>
                  {c.cash < 0.25 * normalEbe(c, t, price) && maxInject > 0 && !selling && (
                    <label className="small">Renflouer la trésorerie : <strong className="num">{money(state, inject[c.id] ?? 0)}</strong>
                      <input type="range" min={0} max={maxInject} step={100} value={inject[c.id] ?? 0}
                        onChange={(e) => setInject((m) => { const v = Number(e.target.value); const n = { ...m }; if (v > 0) n[c.id] = v; else delete n[c.id]; return n; })} />
                    </label>
                  )}
                </div>
              );
            })}
          </div>
          <p className="small muted">Je dirige : tu touches le salaire, la société profite de tes compétences, mais chaque société dirigée en plus de la première coûte 1 point de bonheur par an. Un gérant : il touche le salaire, tu ne gardes que les dividendes.</p>
        </section>
      )}

      <section className="panel expert">
        <h2>Entreprises à reprendre cette année</h2>
        <p className="small muted">
          {isEmployee
            ? 'Racheter une entreprise, c\u2019est quitter ton emploi : plus de salaire fixe, tu vivras de ce qu\u2019elle rapporte. (Pour investir sans quitter ton poste, il y a le capital-investissement dans tes placements.)'
            : 'Une par an au plus. La banque prête une partie du prix, tu apportes le reste.'}
        </p>
        <div className="offers">
          {offers.map((o, i) => {
            const sec = SECTORS[o.sector];
            const withCaution = !!caution[i];
            const f = financing(o, withCaution);
            const chosen = buy === i;
            const sal = expectedSalary(o);
            const tooBig = f.apport > liquidAssets(p, t) + 1e-6;
            return (
              <div key={o.name} className={`card offer ${chosen ? 'selected' : ''}`}>
                <span className="kind">{sec.label}</span>
                <h3>{o.name}</h3>
                <p className="small">{sec.pitch}</p>
                <div className="ledger num small">
                  <span>Prix</span><span>{money(state, o.price)}</span>
                  <span>Résultat annuel normal</span><span>{money(state, o.ebe)}</span>
                  <span>Prêt de la banque</span><span>{money(state, f.loan)}</span>
                  <span><strong>Ton apport</strong></span><span><strong>{money(state, f.apport)}</strong></span>
                  <span>Échéance du prêt (7 ans)</span><span>{money(state, f.payment)}/an</span>
                  <span>Ton salaire si tu diriges</span><span>≈ {money(state, sal)}/an</span>
                </div>
                <p className="small muted">Coup dur : {pctOf(sec.shock)} de risque par an (plus les 2 premières années), l'année est alors en perte ({pctOf(SHOCK_RESULT)} du résultat). En krach : résultat ×{sec.cycle.krach.toFixed(2).replace('.', ',')}. Métier : {SKILLS[sec.skill].toLowerCase()}.</p>
                <div className="row wrap">
                  <button className={!withCaution ? 'selected' : ''} onClick={() => setCaution((m) => ({ ...m, [i]: false }))}>Sans caution</button>
                  <button className={withCaution ? 'selected' : ''} onClick={() => setCaution((m) => ({ ...m, [i]: true }))}>Je me porte caution</button>
                </div>
                {chosen && <p className="small"><strong>Pour l'apport, vends ce qu'il faut dans tes placements ci-dessous.</strong></p>}
                <p className="small muted">{withCaution ? 'La banque prête plus. Mais en cas de faillite, sa dette devient la tienne.' : 'La banque prête moins. En cas de faillite, tu ne perds que ton apport.'}</p>
                <button className={chosen ? 'selected primary-outline' : ''} aria-pressed={chosen} disabled={!chosen && tooBig} onClick={() => setBuy(chosen ? null : i)}>
                  {chosen ? 'Rachat prévu ✓' : tooBig ? `Apport trop élevé (tu as ${money(state, liquidAssets(p, t))} mobilisables)` : isEmployee ? 'Quitter mon emploi et racheter' : 'Racheter'}
                </button>
              </div>
            );
          })}
        </div>
        {buy !== null && (
          <div className="row wrap">
            <span className="small">Qui dirige la nouvelle entreprise ?</span>
            <button className={self ? 'selected' : ''} disabled={selfCount >= cap} onClick={() => setSelf(true)}>Moi</button>
            <button className={!self || selfCount >= cap ? 'selected' : ''} onClick={() => setSelf(false)}>Un gérant</button>
          </div>
        )}
      </section>
    </>
  );
}
