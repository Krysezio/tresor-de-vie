import { useState } from 'react';
import {
  MODE, lifeCost, liquidAssets, newPotsAt, tentationCost, totalDebt, type Decision, type GameState, type PotId,
} from '../engine';
import { Portfolio, emptyPlan, type Plan } from './Portfolio';
import { ExpertPanel, emptyExpertPlan, type ExpertPlan } from './Expert';
import { Fiche, Gauges, Objectives, TopBar, isKid, money } from './shared';
import { Listen } from './speech';

export function Turn({ state, slot, onDone }: { state: GameState; slot: number; onDone: (d: Decision) => void }) {
  const p = state.players[slot];
  const log = p.current!;
  const kid = isKid(state);
  const mp = MODE[state.config.mode];
  const step = kid ? 1 : 100;
  const fresh = newPotsAt(state.config.mode, state.config.smallKid, state.tour);
  const tCost = tentationCost(state, p);

  const [plan, setPlan] = useState<Plan>(emptyPlan);
  const expert = !!state.config.expert && !kid;
  const [xp, setXp] = useState<ExpertPlan>(emptyExpertPlan);
  const [repay, setRepay] = useState(0);
  const [accept, setAccept] = useState(false);
  const [insured, setInsured] = useState(p.insured);
  const cf = log.carrefour;
  const [choice, setChoice] = useState<number | null>(null);
  const choiceCost = cf && choice !== null ? Math.min(lifeCost(state, cf.options[choice].effect), Math.max(0, p.cash)) : 0;
  // Fiches à montrer : d'abord les nouveaux placements du tour, puis celles demandées avec « ? ».
  const [queue, setQueue] = useState<PotId[]>(fresh);
  const [manual, setManual] = useState<PotId | null>(null);
  const fiche = manual ?? queue[0] ?? null;
  const closeFiche = () => { if (manual) setManual(null); else setQueue((q) => q.slice(1)); };

  // Argent disponible avant la répartition, puis après (la répartition ajoute les ventes immédiates et retire les achats)
  const budget = Math.floor(p.cash - (accept ? tCost : 0) - choiceCost - repay - xp.cost);
  const free = Math.floor(budget + plan.cashNow + 1e-6);

  const decide = () => {
    onDone({
      invest: plan.invest, sell: plan.sell, remere: plan.remere, buyback: plan.buyback,
      immoCredit: plan.credits.immo ?? 0, immoCredits: plan.credits,
      repay, acceptTentation: accept, insured,
      carrefourChoice: choice ?? undefined,
      ...(expert ? { careerAction: xp.careerAction, buy: xp.buy, sellCompanies: xp.sellCompanies, inject: xp.inject, manage: xp.manage } : {}),
    });
  };
  const vieText = log.vie ? `${log.vie.title}. ${log.vie.text}` : '';

  return (
    <div className="app">
      <TopBar state={state} />
      <div className="turn-layout">
        <aside style={{ display: 'grid', gap: 20 }}>
          <Gauges state={state} p={p} />
          <Objectives state={state} p={p} />
        </aside>

        <main style={{ display: 'grid', gap: 20, minWidth: 0 }}>
          <section className="panel">
            <h2>{p.name}, voici ton année</h2>
            <div className="grid2">
              <div className="ledger num">
                <span>{kid ? 'Argent de poche' : expert && p.career === 'entrepreneur' ? 'Salaire de dirigeant et dividendes' : 'Salaire net'}</span><span className="delta">+{money(state, log.income)}</span>
                {log.expenses > 0 && (<><span>{kid ? 'Assurance' : 'Dépenses de vie et assurance'}</span><span className="delta neg">{money(state, -log.expenses)}</span></>)}
                {log.debtService > 0 && (<><span>Remboursements de dettes</span><span className="delta neg">{money(state, -log.debtService)}</span></>)}
                {log.saleIn > 0 && (<><span>{kid ? 'Vente de ta maison' : 'Vente immobilière encaissée'}</span><span className="delta">+{money(state, log.saleIn)}</span></>)}
                {log.remereLost > 0 && (<><span style={{ gridColumn: '1 / -1', color: 'var(--loss)' }}>Réméré non racheté à temps : bien de {money(state, log.remereLost)} définitivement perdu.</span></>)}
                {log.bankrupt?.map((b) => (
                  <span key={b.name} style={{ gridColumn: '1 / -1', color: 'var(--loss)' }}>
                    <strong>Faillite de {b.name}.</strong> {b.caution ? `Tu t’étais porté caution : ${money(state, b.debt)} de dette passent à ta charge.` : 'Sans caution : tu perds ton apport, mais rien de plus.'}
                  </span>
                ))}
                {log.backToWork && (<span style={{ gridColumn: '1 / -1' }}>Sans entreprise, tu retrouves un emploi salarié. Une allocation t’a aidé cette année.</span>)}
                {log.burnout && (<><span style={{ gridColumn: '1 / -1', color: 'var(--loss)' }}>Épuisement : revenu réduit de 10 % cette année.</span></>)}
              </div>
              {log.vie && (
                <div className={`card vie ${log.vieCost > 0 ? 'bad' : log.vieCost < 0 ? 'good' : ''}`}>
                  <div className="row between"><span className="kind">Carte Vie</span><Listen text={vieText} /></div>
                  <h3>{log.vie.title}</h3>
                  <p>{log.vie.text}</p>
                  {log.vie.effect.type === 'depense' && log.vieCost === 0 && <p className="small"><strong>Couvert par ton assurance.</strong></p>}
                  {log.vie.effect.type === 'perte_revenu' && p.insured && <p className="small"><strong>Ton assurance compense : aucune perte.</strong></p>}
                  {log.forcedSale > 0 && <p className="small"><strong>Pas assez de trésorerie : {money(state, log.forcedSale)} de placements vendus d'office, avec des frais.</strong></p>}
                </div>
              )}
            </div>
            {log.tentation && (
              <div className="card tentation">
                <div className="row between">
                  <span className="kind">Tentation</span>
                  <Listen text={`${log.tentation.title}. ${log.tentation.text}`} />
                </div>
                <div className="row between">
                  <div style={{ minWidth: 0 }}>
                    <h3>{log.tentation.title}</h3>
                    <p className="small">{log.tentation.text} {log.tentation.credit ? `Coût : ${money(state, log.tentation.cost * state.priceLevel)} à crédit.` : `Coût : ${money(state, tCost)}.`} Bonheur + {log.tentation.bonheur}.</p>
                  </div>
                  <div className="row">
                    <button className={accept ? 'selected' : ''} disabled={!accept && !log.tentation.credit && tCost > free} onClick={() => setAccept(true)}>{kid ? 'Je craque' : 'Je me fais plaisir'}</button>
                    <button className={!accept ? 'selected' : ''} onClick={() => setAccept(false)}>Je résiste</button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {cf && (
            <section className="card carrefour">
              <div className="row between">
                <span className="kind">Carrefour de vie · à toi de choisir</span>
                <Listen text={`${cf.title}. ${cf.text} ${cf.options.map((o) => `${o.label} : ${o.detail}`).join(' Ou bien : ')}`} />
              </div>
              <h2>{cf.title}</h2>
              <p>{cf.text}</p>
              <div className="options">
                {cf.options.map((o, i) => {
                  const cost = lifeCost(state, o.effect);
                  const tooExpensive = cost > liquidAssets(p, state.tour);
                  const fromSavings = !tooExpensive && cost > p.cash;
                  return (
                    <button key={o.label} className={`option ${choice === i ? 'selected' : ''}`} disabled={tooExpensive} aria-pressed={choice === i} onClick={() => setChoice(i)}>
                      <strong>{o.label}</strong>
                      <span className="small">{o.detail}</span>
                      {cost > 0 && <span className="cost num">Coût : {money(state, cost)}{tooExpensive ? ' · pas assez d\u2019argent' : fromSavings ? (kid ? ' · pris dans tes pots' : ' · pris sur ton épargne') : ''}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {expert && <ExpertPanel state={state} p={p} onPlan={setXp} />}

          <div className="cashbox">
            <div>
              <div className="label" style={{ color: 'inherit', opacity: 0.8 }}>{kid ? 'Pièces à ranger' : 'Trésorerie à répartir'}</div>
              <div className="amount num">{money(state, free)}</div>
            </div>
            <p className="small" style={{ maxWidth: '40ch' }}>{kid ? 'Ce que tu ne ranges pas reste dans ta poche et ne pousse pas.' : 'Ce qui n\u2019est pas placé reste sur le compte courant, sans rendement.'}</p>
          </div>

          <Portfolio state={state} p={p} budget={budget} onPlan={setPlan} onHelp={setManual} />

          <section className="grid2">
            <div className="panel">
              <h3>{kid ? 'Ce que tu dois' : 'Dettes'}</h3>
              {p.debts.length === 0 && <p className="muted">{kid ? 'Tu ne dois rien à personne.' : 'Aucune dette.'}</p>}
              {p.debts.map((d) => (
                <div key={d.id} className="ledger num">
                  <span>{d.label}{d.rate > 0 ? ` · ${(d.rate * 100).toFixed(1).replace('.', ',')} %` : ' · sans intérêt'}</span><span>{money(state, d.principal)}</span>
                </div>
              ))}
              {p.debts.length > 0 && (
                <>
                  <input id="repay" type="range" min={0} max={Math.floor(Math.min(totalDebt(p), repay + Math.max(0, free)))} step={step} value={repay}
                    aria-label="Rembourser par avance" onChange={(e) => setRepay(Number(e.target.value))} />
                  <p className="small num">Rembourser par avance : <strong>{money(state, repay)}</strong>{!kid ? ' — la dette la plus chère d\u2019abord.' : ''}</p>
                </>
              )}
            </div>
            <div className="panel">
              <h3>Assurance</h3>
              <p className="small muted">{kid ? `Pour ${money(state, mp.insurancePremium)} par tour, tes lunettes, la vitre du voisin et les jours malade sont couverts.` : `Pour ${money(state, mp.insurancePremium * state.priceLevel)} par an, elle couvre les sinistres et la perte de revenu après un accident ou un licenciement.`}</p>
              <div className="row">
                <button className={insured ? 'selected' : ''} onClick={() => setInsured(true)}>Je m'assure</button>
                <button className={!insured ? 'selected' : ''} onClick={() => setInsured(false)}>Sans assurance</button>
              </div>
            </div>
          </section>

          <div className="row between">
            <p className="muted small">{free > 0 ? (kid ? `${money(state, free)} resteront dans ta poche, sans pousser.` : `${money(state, free)} resteront sur ton compte, sans rendement.`) : (kid ? 'Toutes tes pièces sont rangées.' : 'Tout ton argent est réparti.')}</p>
            <button className="primary" disabled={free < 0 || (!!cf && choice === null)} onClick={decide}>{cf && choice === null ? 'Choisis ton carrefour de vie' : free < 0 ? 'Pas assez de trésorerie : vends des placements' : 'Valider mes choix'}</button>
          </div>
        </main>
      </div>
      {fiche && <Fiche key={fiche} state={state} id={fiche} fresh={!manual} onClose={closeFiche} />}
    </div>
  );
}
