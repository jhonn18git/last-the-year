import test from "node:test";
import assert from "node:assert/strict";
import { simulate, fixes, stress, loanCost, totals, clean } from "../engine.js";

const base = { name: "A", fees: 1200, pay: "1", once: 0, rent: 100, food: 100, transport: 0, materials: 0, savings: 1500, family: 150, job: 0, grant: 0, grantMonth: 1, loan: 0, rate: 0, years: 4, repay: 5 };

test("finds the first month below zero", () => {
  const r = simulate(base); // 1500 - 1200 = 300, then 50 less each month
  assert.equal(r.months[0].balance, 250);
  assert.equal(r.months[5].balance, 0);
  assert.equal(r.broke, 6);
  assert.equal(r.gap, 300);
});

test("money in minus money out equals the change in balance", () => {
  for (const pay of ["1", "2", "12"]) {
    const r = simulate({ ...base, pay, job: 33, grant: 400, grantMonth: 7, loan: 90, once: 70 });
    const add = (k) => r.months.reduce((s, m) => s + Object.values(m[k]).reduce((a, b) => a + b, 0), 0);
    assert.ok(Math.abs(1500 + add("in") - add("out") - r.end) < 0.1);
  }
});

test("every suggested fix works alone, and one unit less does not", () => {
  let seen = 0;
  for (let i = 0; i < 4000; i++) {
    const R = (a) => Math.floor(Math.random() * a);
    const o = { ...base, fees: R(6000), pay: ["1", "2", "12"][R(3)], once: R(500), rent: R(300), food: R(200), savings: R(3000), family: R(300), job: R(200), grant: R(2) * R(3000), grantMonth: 1 + R(12), rate: R(30), loan: R(500) };
    if (simulate(o).broke < 0) { assert.deepEqual(fixes(o), []); continue; }
    seen++;
    for (const f of fixes(o)) {
      if (f.kind === "split") assert.equal(simulate({ ...o, pay: f.pay }).broke, -1);
      if (f.kind === "grantSooner") { assert.equal(simulate({ ...o, grantMonth: f.month }).broke, -1); assert.ok(simulate({ ...o, grantMonth: f.month + 1 }).broke >= 0); }
      if (f.kind === "monthly") { assert.equal(simulate({ ...o, family: o.family + f.amount }).broke, -1); assert.ok(simulate({ ...o, family: o.family + f.amount - 1 }).broke >= 0); }
      if (f.kind === "saveFirst") { assert.equal(simulate({ ...o, savings: o.savings + f.amount }).broke, -1); assert.ok(simulate({ ...o, savings: o.savings + f.amount - 1 }).broke >= 0); }
      if (f.kind === "borrow") assert.equal(simulate({ ...o, loan: o.loan + f.amount }).broke, -1);
    }
  }
  assert.ok(seen > 500);
});

test("a loan is paid back to zero by its monthly payment", () => {
  const { monthly, extra } = loanCost(10000, 12, 5);
  let owed = 10000;
  for (let i = 0; i < 60; i++) owed = owed * 1.01 - monthly;
  assert.ok(Math.abs(owed) < 0.01);
  assert.ok(extra > 3300 && extra < 3400); // 222.44 a month
  assert.equal(loanCost(1200, 0, 1).monthly, 100);
});

test("problems only make things worse, and only the ones that apply are shown", () => {
  const o = { ...base, job: 40, grant: 500, grantMonth: 11 };
  assert.deepEqual(stress(o).map((s) => s.id), ["grantLate", "jobStops", "familyMisses", "pricesUp"]);
  for (const s of stress(o)) assert.ok(s.lowest <= simulate(o).lowest);
  assert.deepEqual(stress(base).map((s) => s.id), ["familyMisses", "pricesUp"]);
});

test("bad input never breaks the numbers", () => {
  const c = clean({ fees: "abc", rent: -5, years: 999, pay: "7", rate: Infinity, grantMonth: 40 });
  assert.deepEqual([c.fees, c.rent, c.years, c.pay, c.rate, c.grantMonth], [0, 0, 10, "1", 0, 12]);
  assert.ok(Number.isFinite(simulate({}).end));
  assert.equal(totals(base).degree, (1200 + 2400) * 4);
});
