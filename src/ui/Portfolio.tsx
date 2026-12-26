import { useEffect, useMemo, useState } from 'react';
import {
  IMMO_ENTRY_FEE, IMMO_KINDS, MODE, QUICK_SALE, REMERE, allPotsFor, buybackPrice, isImmo, maxMortgage,
  newPotsAt, openPots, unlockTour, type GameState, type Player, type PotId,
} from '../engine';
import { PotIcon } from './icons';
import { isKid, money, potHint, potName, realName, showRealName } from './shared';

type Amounts = Partial<Record<PotId, number>>;

/** Ce que l'écran de répartition demande au moteur, et son effet sur la trésorerie de ce tour. */
export interface Plan {
  invest: Amounts;
  sell: Amounts;
  remere: Amounts;
  buyback: number[];
  credits: Amounts;
  cashNow: number;
}

export const emptyPlan = (): Plan => ({ invest: {}, sell: {}, remere: {}, buyback: [], credits: {}, cashNow: 0 });

const INSTANT: PotId[] = ['livret', 'oblig', 'actions', 'spec'];

function Slider({ id, value, min, max, step, label, onChange, disabled }: {
  id: string; value: number; min: number; max: number; step: number; label: string; onChange: (v: number) => void; disabled?: boolean;
}) {
  return (
    <input id={id} type="range" min={min} max={Math.max(min + step, max)} step="any" value={value} aria-label={label}
      disabled={disabled || max <= min}
      onChange={(e) => {
        const raw = Number(e.target.value);
        const v = raw >= max - step / 2 ? max : raw <= min + step / 2 ? min : Math.round(raw / step) * step;
        onChange(Math.max(min, Math.min(max, v)));
      }} />
  );
}

export function Portfolio({ state, p, budget, onPlan, onHelp }: {
  state: GameState; p: Player; budget: number; onPlan: (plan: Plan) => void; onHelp: (k: PotId) => void;
}) {
  const kid = isKid(state);
  const t = state.tour;
  const mp = MODE[state.config.mode];
  const step = kid ? 1 : 10;
  const { mode: gm, smallKid } = state.config;
  const { fresh, locked, instant, slow } = useMemo(() => {
    const o = openPots(state);
    return {
      fresh: newPotsAt(gm, smallKid, t),
      locked: allPotsFor(gm, smallKid).filter((k) => !o.includes(k)),
      instant: o.filter((k) => INSTANT.includes(k)),
      slow: o.filter((k) => !INSTANT.includes(k)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gm, smallKid, t]);
  const unlockedPe = p.peLots.filter((l) => l.unlock <= t).reduce((s, l) => s + l.amount, 0);
  const mentor = p.mentorUntil >= t;

  const [target, setTarget] = useState<Amounts>(() => Object.fromEntries(instant.map((k) => [k, p.pots[k]])));
  const [add, setAdd] = useState<Amounts>({});
  const [immoSell, setImmoSell] = useState<Amounts>({});
  const [saleMode, setSaleMode] = useState<Partial<Record<PotId, 'classic' | 'remere'>>>({});
  const [peSell, setPeSell] = useState(0);
  const [buyback, setBuyback] = useState<number[]>([]);
  const [credits, setCredits] = useState<Amounts>({});

  const plan = useMemo<Plan>(() => {
    const invest: Amounts = {}; const sell: Amounts = {}; const remere: Amounts = {};
    let cashNow = 0;
    for (const k of instant) {
      const d = (target[k] ?? p.pots[k]) - p.pots[k];
      if (d > 0.5) { invest[k] = d; cashNow -= d; }
      if (d < -0.5) { sell[k] = -d; cashNow -= d; }
    }
    for (const k of slow) {
      const a = add[k] ?? 0;
      if (a > 0) { invest[k] = a; cashNow -= a; }
      const s = immoSell[k] ?? 0;
      if (isImmo(k) && s > 0) {
        if (saleMode[k] === 'remere') { remere[k] = s; cashNow += s * (kid ? QUICK_SALE : REMERE.share); }
        else sell[k] = s;
      }
    }
    if (peSell > 0) { sell.pe = peSell; cashNow += peSell; }
    for (const i of buyback) cashNow -= buybackPrice(p.remeres[i], t);
    return { invest, sell, remere, buyback, credits, cashNow };
  }, [target, add, immoSell, saleMode, peSell, buyback, credits, p, t, instant, slow, kid]);

  useEffect(() => { onPlan(plan); }, [plan, onPlan]);
  const free = budget + plan.cashNow;

  const head = (k: PotId) => (
    <div className="pot-head">
      <div className="pot-name">
        <strong>{potName(state, k)}</strong>
        <button className="chip help" aria-label={`Comprendre : ${potName(state, k)}`} onClick={() => onHelp(k)}>?</button>
        {fresh.includes(k) && <span className="badge-new">Nouveau</span>}
      </div>
      <span className="num">{kid ? 'Dedans : ' : 'Détenu : '}<strong>{money(state, p.pots[k])}</strong></span>
    </div>
  );
  const hint = (k: PotId) => (
    <p className="small muted">{showRealName(state) && <span className="real">En vrai : {realName(k)}. </span>}{potHint(state, k)}</p>
  );

  return (
    <section className="panel">
      <div className="row between">
        <h2>{kid ? 'Range tes pièces dans les pots' : 'Répartis ton argent'}</h2>
        <span className="small muted">{kid ? 'Touche « ? » pour comprendre un pot.' : '« ? » ouvre la fiche de chaque placement.'}</span>
      </div>

      <div className="liq-group">
        <div className="liq-title">
          <span className="liq-badge instant">{kid ? 'Tout de suite' : 'Vente immédiate'}</span>
          <p className="small">{kid
            ? 'Glisse vers la droite pour ranger des pièces, vers la gauche pour les reprendre. Les pièces reprises sont tout de suite dans ta poche.'
            : 'Glisse vers la droite pour acheter, vers la gauche pour vendre. L\u2019argent d\u2019une vente arrive tout de suite dans ta trésorerie.'}</p>
        </div>
        <div className="pots">
          {instant.map((k) => {
            const cur = p.pots[k];
            const tg = target[k] ?? cur;
            const d = tg - cur;
            const max = cur + Math.max(0, free + d);
            return (
              <div className={`pot ${fresh.includes(k) ? 'fresh' : ''}`} key={k}>
                <PotIcon id={k} />
                {head(k)}
                {hint(k)}
                <div className="pot-controls">
                  <Slider id={`target-${k}`} value={tg} min={0} max={max} step={step} label={`Montant dans ${potName(state, k)}`}
                    onChange={(v) => setTarget((a) => ({ ...a, [k]: v }))} />
                  <div className="row">
                    <button className="chip" disabled={tg <= 0.5} onClick={() => setTarget((a) => ({ ...a, [k]: 0 }))}>{kid ? 'Tout reprendre' : 'Tout vendre'}</button>
                    <button className="chip" disabled={free <= 0} onClick={() => setTarget((a) => ({ ...a, [k]: max }))}>{kid ? 'Tout ranger ici' : 'Tout placer ici'}</button>
                    {Math.abs(d) > 0.5 && <button className="chip" onClick={() => setTarget((a) => ({ ...a, [k]: cur }))}>Annuler</button>}
                  </div>
                </div>
                <p className={`small num move ${d > 0.5 ? 'up' : d < -0.5 ? 'down' : ''}`}>
                  {d > 0.5 ? `${kid ? 'Tu ranges' : 'Achat'} : + ${money(state, d)} → ${money(state, tg)}`
                    : d < -0.5 ? `${kid ? 'Tu reprends' : 'Vente'} : ${money(state, -d)} ${kid ? 'dans ta poche' : 'dans ta trésorerie'} tout de suite → reste ${money(state, tg)}`
                      : kid ? 'Pas de changement.' : 'Pas de changement.'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {slow.length > 0 && (
        <div className="liq-group">
          <div className="liq-title">
            <span className="liq-badge slow">{kid ? 'Il faut attendre' : 'Long à vendre ou bloqué'}</span>
            <p className="small">{kid
              ? 'Pour revendre une maison, il faut trouver un acheteur : les pièces arrivent au tour suivant. La boutique, elle, garde ton argent quelques tours.'
              : 'L\u2019immobilier se vend en 1 à 2 tours, sauf en réméré (moins cher, mais tout de suite). Le private equity est bloqué 5 ans par mise.'}</p>
          </div>
          <div className="pots">
            {slow.map((k) => {
              const cur = p.pots[k];
              const a = add[k] ?? 0;
              const maxAdd = a + Math.max(0, free);
              if (k === 'pe') {
                const peMin = mp.peTicket * state.priceLevel;
                const lots = p.peLots;
                return (
                  <div className={`pot ${fresh.includes(k) ? 'fresh' : ''}`} key={k}>
                    <PotIcon id={k} />
                    {head(k)}
                    {hint(k)}
                    <div className="sub">
                      <span className="label">{kid ? 'Mettre des pièces' : 'Investir'} · mise minimale {money(state, peMin)}</span>
                      <div className="pot-controls">
                        <Slider id="add-pe" value={a} min={0} max={maxAdd} step={step} label="Investir dans le private equity" onChange={(v) => setAdd((x) => ({ ...x, pe: v }))} />
                        <span className="num small">{money(state, a)}</span>
                      </div>
                      {a > 0 && a < peMin && <p className="small warn">Mise trop faible : elle ne sera pas prise en compte.</p>}
                      {a >= peMin && <p className="small muted">Cet argent sera bloqué jusqu'au tour {t + mp.peLock}.</p>}
                    </div>
                    {lots.length > 0 && (
                      <div className="sub">
                        <span className="label">{kid ? 'Tes pièces dans la boutique' : 'Tes mises'}</span>
                        <div className="lots">
                          {lots.map((l, i) => (
                            <span key={i} className={`tag ${l.unlock <= t ? 'good' : ''}`}>{money(state, l.amount)} · {l.unlock <= t ? 'disponible' : `bloqué jusqu\u2019au tour ${l.unlock}`}</span>
                          ))}
                        </div>
                        {unlockedPe > 0.5 && (
                          <div className="pot-controls">
                            <Slider id="sell-pe" value={peSell} min={0} max={unlockedPe} step={step} label="Récupérer du private equity" onChange={setPeSell} />
                            <span className="num small">{kid ? 'Reprendre' : 'Récupérer'} {money(state, peSell)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              }
              const kind = IMMO_KINDS[k as 'immo'];
              const s = immoSell[k] ?? 0;
              const mode = saleMode[k] ?? 'classic';
              const cMax = !kid && a > 0 ? maxMortgage(state, p, a) : 0;
              const c = Math.min(credits[k] ?? 0, cMax);
              return (
                <div className={`pot ${fresh.includes(k) ? 'fresh' : ''}`} key={k}>
                  <PotIcon id={k} />
                  {head(k)}
                  {hint(k)}
                  <div className="sub">
                    <span className="label">{kid ? 'Acheter' : 'Acheter un bien'}</span>
                    <div className="pot-controls">
                      <Slider id={`add-${k}`} value={a} min={0} max={maxAdd} step={kid ? 1 : 100} label={`Acheter : ${potName(state, k)}`} onChange={(v) => setAdd((x) => ({ ...x, [k]: v }))} />
                      <span className="num small">{kid ? '' : 'Apport '}{money(state, a)}</span>
                    </div>
                    {cMax > 0 && (
                      <div className="pot-controls">
                        <Slider id={`credit-${k}`} value={c} min={0} max={Math.floor(cMax / 1000) * 1000} step={1000} label="Emprunter" onChange={(v) => setCredits((x) => ({ ...x, [k]: v }))} />
                        <span className="num small">Emprunt à 4 % sur 20 ans : <strong>{money(state, c)}</strong></span>
                      </div>
                    )}
                    {a > 0 && <p className="small muted num">{mentor ? 'Pas de frais d\u2019achat grâce à ton mentor.' : `Frais d'achat : ${money(state, (a + c) * IMMO_ENTRY_FEE)}.`}</p>}
                  </div>
                  {cur > 0.5 && (
                    <div className="sub">
                      <span className="label">{kid ? 'Revendre' : 'Vendre'}</span>
                      <div className="pot-controls">
                        <Slider id={`sell-${k}`} value={s} min={0} max={cur} step={kid ? 1 : 100} label={`Vendre : ${potName(state, k)}`} onChange={(v) => setImmoSell((x) => ({ ...x, [k]: v }))} />
                        <span className="num small">{money(state, s)}</span>
                      </div>
                      {s > 0 && (
                        <div className="sale-modes">
                          <button className={`option ${mode === 'classic' ? 'selected' : ''}`} onClick={() => setSaleMode((x) => ({ ...x, [k]: 'classic' }))}>
                            <strong>{kid ? 'Attendre un acheteur' : 'Vente classique'}</strong>
                            <span className="small num">{money(state, s * (1 - kind.exitFee))} {kid ? 'dans ta poche' : 'sur ta trésorerie'} au tour {t + kind.saleDelay}{kid ? '.' : ` (frais ${Math.round(kind.exitFee * 100)} %).`}</span>
                          </button>
                          <button className={`option ${mode === 'remere' ? 'selected' : ''}`} onClick={() => setSaleMode((x) => ({ ...x, [k]: 'remere' }))}>
                            <strong>{kid ? 'Vendre vite' : 'Vente à réméré'}</strong>
                            <span className="small num">{kid
                              ? `${money(state, s * QUICK_SALE)} tout de suite, mais tu perds presque un tiers.`
                              : `${money(state, s * REMERE.share)} tout de suite (70 %). Tu peux racheter le bien jusqu'au tour ${t + REMERE.years}, à ce prix plus ${Math.round(REMERE.premium * 100)} % par an.`}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(p.pendingSales.length > 0 || p.remeres.length > 0) && (
        <div className="liq-group">
          <div className="liq-title"><span className="liq-badge">{kid ? 'En attente' : 'Argent en route et réméré'}</span></div>
          {p.pendingSales.map((x, i) => (
            <p key={i} className="small num">{potName(state, x.pot)} vendu : <strong>{money(state, x.amount)}</strong> arriveront au tour {x.arrive}.</p>
          ))}
          {p.remeres.map((x, i) => {
            const price = buybackPrice(x, t);
            const on = buyback.includes(i);
            const can = on || price <= free;
            return (
              <div key={i} className="row between remere">
                <p className="small num">{potName(state, x.pot)} vendu à réméré : bien estimé {money(state, x.value)}. Rachat possible jusqu'au tour {x.deadline} pour <strong>{money(state, price)}</strong>. {x.deadline === t ? 'Dernier tour pour racheter !' : ''}</p>
                <button className={`chip ${on ? 'selected' : ''}`} disabled={!can} onClick={() => setBuyback((b) => (on ? b.filter((j) => j !== i) : [...b, i]))}>{on ? 'Rachat prévu' : 'Racheter'}</button>
              </div>
            );
          })}
        </div>
      )}

      {locked.length > 0 && (
        <div style={{ display: 'grid', gap: 8 }}>
          <span className="label">{kid ? 'Bientôt' : 'Prochains placements'}</span>
          <div className="locked">
            {locked.map((k) => (
              <span key={k}><PotIcon id={k} />{potName(state, k)} · tour {unlockTour(state.config.mode, state.config.smallKid, k)}</span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
