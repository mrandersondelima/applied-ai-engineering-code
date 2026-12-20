// src/simulation/example.ts
import { SCENARIO_STORE } from './model.js';
import { cascade, router, single, PERFECT_CHECKER, type Strategy } from './strategies.js';
import { report, simulate, breakEven } from './simulate.js';

const SEED = 42, ERROR_COST = 0.8;
const strategies: [string, Strategy, number][] = [
  ['small only', single('small'), 0],
  ['medium only', single('medium'), 0],
  ['large only', single('large'), 0],
  ['ideal router', router({ underestimate: 0, overestimate: 0 }), 0],
  ['router 20% underestimates', router({ underestimate: 0.2, overestimate: 0 }), 0],
  ['perfect cascade (indep.)', cascade({ checker: PERFECT_CHECKER }), 0],
  ['perfect cascade (correl.)', cascade({ checker: PERFECT_CHECKER }), 1],
  ['realistic cascade (correl. 0.5)', cascade({ checker: { acceptsGood: 0.93, acceptsBad: 0.25 } }), 0.5]
];
const results = strategies.map(([name, e, rho]) => simulate(name, e, SCENARIO_STORE, SEED, rho));
console.log(report(results, ERROR_COST));
console.log('Break-even medium vs. large:', breakEven(results[1], results[2]).toFixed(2));
