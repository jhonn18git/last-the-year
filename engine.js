// Month by month money for one study option. No page code here, so it can be tested alone.
export const MONTHS = 12;
const n = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);

/** Turns what the form holds into safe numbers. */
export function clean(o) {
  const out = { name: String(o.name || "").slice(0, 60), pay: ["1", "2", "12"].includes(String(o.pay)) ? String(o.pay) : "1" };
  for (const k of ["fees", "once", "rent", "food", "transport", "materials", "savings", "family", "job", "grant", "loan"]) out[k] = Math.min(n(o[k]), 1e10);
  out.rate = Math.min(n(o.rate), 200);
  out.years = Math.min(Math.max(Math.round(n(o.years)) || 1, 1), 10);
  out.repay = Math.min(Math.max(Math.round(n(o.repay)) || 1, 1), 30);
  out.grantMonth = Math.min(Math.max(Math.round(n(o.grantMonth)) || 1, 1), 12);
  return out;
}

/** Fee due in month m (0 to 11) for one, two or twelve payments. */
export const feeIn = (o, m) => (o.pay === "12" ? o.fees / 12 : o.pay === "2" ? (m === 0 || m === 6 ? o.fees / 2 : 0) : m === 0 ? o.fees : 0);

/** Things that go wrong in real life. Each returns changed rules for the same option. */
export const SHOCKS = {
  grantLate: { applies: (o) => o.grant > 0, rules: { grantDelay: 2 } },
  jobStops: { applies: (o) => o.job > 0, rules: { jobOff: [5, 6] } },
  familyMisses: { applies: (o) => o.family > 0, rules: { familyOff: [3, 4] } },
  pricesUp: { applies: (o) => o.rent + o.food + o.transport + o.materials > 0, rules: { prices: 1.15 } },
};

export function simulate(option, rules = {}) {
  const o = clean(option);
  const { grantDelay = 0, jobOff = [], familyOff = [], prices = 1 } = rules;
  let balance = o.savings;
  const months = [];
  for (let m = 0; m < MONTHS; m++) {
    const inn = {
      family: familyOff.includes(m) ? 0 : o.family,
      job: jobOff.includes(m) ? 0 : o.job,
      grant: m === o.grantMonth - 1 + grantDelay ? o.grant : 0,
      loan: m === 0 ? o.loan : 0,
    };
    const out = { fees: feeIn(o, m), once: m === 0 ? o.once : 0 };
    for (const k of ["rent", "food", "transport", "materials"]) out[k] = o[k] * prices;
    const start = balance;
    for (const v of Object.values(inn)) balance += v;
    for (const v of Object.values(out)) balance -= v;
    balance = Math.round(balance * 100) / 100;
    months.push({ start, in: inn, out, balance });
  }
  const broke = months.findIndex((x) => x.balance < 0);
  const lowest = Math.min(...months.map((x) => x.balance));
  return { months, broke, lowest, gap: lowest < 0 ? -lowest : 0, end: balance };
}

/** Even monthly payment for a loan, and what it costs above the money borrowed. */
export function loanCost(amount, yearlyRate, years) {
  const k = Math.max(Math.round(years * 12), 1), r = yearlyRate / 1200;
  const monthly = r === 0 ? amount / k : (amount * r) / (1 - (1 + r) ** -k);
  return { monthly, total: monthly * k, extra: monthly * k - amount };
}

export function totals(option) {
  const o = clean(option);
  const year = o.fees + 12 * (o.rent + o.food + o.transport + o.materials);
  return { year, degree: year * o.years + o.once, borrowed: o.loan * o.years, ...loanCost(o.loan * o.years, o.rate, o.repay) };
}

/** Single changes that, each on its own, keep every month at zero or above. */
export function fixes(option, rules = {}) {
  const o = clean(option), base = simulate(o, rules);
  if (base.broke < 0) return [];
  const list = [];
  const works = (change) => simulate({ ...o, ...change }, rules).broke < 0;
  for (const pay of ["2", "12"]) if (+pay > +o.pay && o.fees > 0 && works({ pay })) { list.push({ kind: "split", pay }); break; }
  if (o.grant > 0 && o.grantMonth > 1) for (let g = o.grantMonth - 1; g >= 1; g--) if (works({ grantMonth: g })) { list.push({ kind: "grantSooner", month: g }); break; }
  const monthly = Math.ceil(Math.max(...base.months.map((x, m) => -x.balance / (m + 1))));
  list.push({ kind: "monthly", amount: monthly });
  list.push({ kind: "saveFirst", amount: Math.ceil(base.gap) });
  list.push({ kind: "borrow", amount: Math.ceil(base.gap), ...loanCost(Math.ceil(base.gap), o.rate, o.repay) });
  return list;
}

/** Which of the four problems would leave this option without money. */
export function stress(option) {
  const o = clean(option);
  return Object.entries(SHOCKS).filter(([, s]) => s.applies(o)).map(([id, s]) => ({ id, ...simulate(o, s.rules) }));
}
