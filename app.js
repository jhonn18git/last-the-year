import { simulate, fixes, stress, totals, clean } from "./engine.js";
import TEXT from "./text.js";
const $ = (s) => document.querySelector(s), esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const KEYS = ["name", "fees", "pay", "once", "years", "rent", "food", "transport", "materials", "savings", "family", "job", "grant", "grantMonth", "loan", "rate", "repay"];
const GROUPS = { cost: ["fees", "pay", "once", "years"], living: ["rent", "food", "transport", "materials"], have: ["savings", "family", "job", "grant", "grantMonth", "loan", "rate", "repay"] };
const sample = (t) => [
  { name: t.samples[0], fees: 180, pay: "2", once: 60, years: 5, rent: 0, food: 70, transport: 25, materials: 30, savings: 480, family: 90, job: 40, grant: 0, grantMonth: 1, loan: 0, rate: 12, repay: 5 },
  { name: t.samples[1], fees: 2400, pay: "2", once: 200, years: 4, rent: 140, food: 110, transport: 20, materials: 35, savings: 1900, family: 220, job: 120, grant: 900, grantMonth: 9, loan: 0, rate: 12, repay: 5 },
];
let lang = (navigator.language || "en").startsWith("es") ? "es" : "en", cur = "$", plans, at = 1, open = null;
const T = () => TEXT[lang], cash = (v) => { const r = Math.round(v); return `${r < 0 ? "−" : ""}${cur}${cur.length > 1 ? "\u00a0" : ""}${Math.abs(r).toLocaleString("en-US")}`; };

// The plan lives in the part of the address after "#", which browsers never send to a server.
const save = () => history.replaceState(null, "", "#" + encodeURIComponent(JSON.stringify([lang, cur, ...plans.map((p) => KEYS.map((k) => p[k]))])));
function load() {
  try {
    const [l, c, ...rows] = JSON.parse(decodeURIComponent(location.hash.slice(1)));
    if (!TEXT[l] || rows.length !== 2) throw 0;
    lang = l; cur = String(c).slice(0, 4);
    plans = rows.map((r) => clean(Object.fromEntries(KEYS.map((k, i) => [k, r[i]]))));
  } catch { plans = sample(T()); }
}

function drawPlans() {
  const t = T(), runs = plans.map((p) => simulate(p));
  const all = runs.flatMap((r) => r.months.map((m) => m.balance)), hi = Math.max(1, ...all), lo = Math.min(0, ...all), span = hi - lo, zero = (hi / span) * 100;
  $("#plans").innerHTML = runs.map((r, i) => `<article class="plan"><header><h3>${esc(plans[i].name)}</h3><p class="verdict ${r.broke < 0 ? "good" : "bad"}">${r.broke < 0 ? t.lasts(cash(r.end)) : t.breaks(r.broke + 1, cash(r.gap))}</p></header>
<div class="year">${r.months.map((m, k) => { const h = (Math.abs(m.balance) / span) * 100, neg = m.balance < 0;
    return `<button type="button" class="m${neg ? " neg" : ""}" data-i="${i}" data-m="${k}" aria-pressed="${open?.i === i && open.m === k}" aria-label="${t.month(k + 1)}: ${cash(m.balance)}"><i><b style="height:${h}%;top:${neg ? zero : zero - h}%"></b><u style="top:calc(${zero}% - ${zero > 99 ? 1.5 : 0}px)"></u></i><span>${t.months[k]}<small>${Math.round(m.balance).toLocaleString("en-US").replace("-", "−")}</small></span></button>`; }).join("")}</div>${open?.i === i ? day(r.months[open.m], open.m) : ""}</article>`).join("");
}
function day(m, k) {
  const t = T(), list = (o) => { const e = Object.entries(o).filter(([, v]) => v > 0); return e.length ? `<dl>${e.map(([a, v]) => `<dt>${t.items[a]}</dt><dd>${cash(v)}</dd>`).join("")}</dl>` : t.none; };
  return `<div class="day"><div><h4>${t.month(k + 1)}</h4><dl><dt>${t.start}</dt><dd>${cash(m.start)}</dd><dt>${t.left}</dt><dd><strong>${cash(m.balance)}</strong></dd></dl></div><div><h4>${t.inn}</h4>${list(m.in)}</div><div><h4>${t.out}</h4>${list(m.out)}</div></div>`;
}
const drawTabs = () => { $("#tabs").innerHTML = plans.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="${i === at}">${esc(p.name)}</button>`).join(""); };
function drawForm() {
  const t = T(), p = plans[at];
  $("#form").innerHTML = `<label class="wide">${t.f.name}<input name="name" maxlength="60" value="${esc(p.name)}"></label>` + Object.entries(GROUPS).map(([g, ks]) => `<fieldset><legend>${t[g]}</legend>${ks.map((k) => `<label>${t.f[k]}${k === "pay" ? `<select name="pay">${Object.entries(t.pays).map(([v, s]) => `<option value="${v}"${v === p.pay ? " selected" : ""}>${s}</option>`).join("")}</select>` : `<input name="${k}" type="number" min="${{ years: 1, grantMonth: 1, repay: 1 }[k] || 0}" ${{ years: 'max="10"', grantMonth: 'max="12"', repay: 'max="30"' }[k] || ""} step="any" inputmode="decimal" value="${p[k]}">`}</label>`).join("")}</fieldset>`).join("");
}
function drawAnswers() {
  const t = T(), p = plans[at], base = simulate(p), f = fixes(p), s = stress(p);
  $("#fixP").textContent = f.length ? t.fixP(p.name) : t.fine(p.name);
  $("#fixes").innerHTML = f.map((x) => { const [a, b] = t.fix[x.kind](x, cash); return `<li><strong>${a}</strong>${b}</li>`; }).join("");
  $("#shocks").innerHTML = s.map((x) => `<li><strong>${t.shock[x.id]}</strong><span class="${x.broke < 0 ? "good" : "bad"}">${x.broke < 0 ? t.holds(cash(x.lowest)) : base.broke === x.broke ? t.worse(cash(x.gap)) : t.falls(x.broke + 1, cash(x.gap))}</span></li>`).join("") || `<li>${t.noShock}</li>`;
  const c = t.cmp, d = plans.map((q) => ({ r: simulate(q), t: totals(q), s: stress(q) }));
  const row = (name, fn) => `<tr><th scope="row">${name}</th>${d.map((x) => `<td>${fn(x)}</td>`).join("")}</tr>`;
  $("#table").innerHTML = `<thead><tr><td></td>${plans.map((q) => `<th scope="col">${esc(q.name)}</th>`).join("")}</tr></thead><tbody>` + row(c.broke, (x) => (x.r.broke < 0 ? c.never : t.month(x.r.broke + 1))) + row(c.year, (x) => cash(x.t.year)) + row(c.degree, (x) => cash(x.t.degree)) + row(c.debt, (x) => cash(x.t.borrowed)) + row(c.monthly, (x) => t.a_month(cash(x.t.monthly))) + row(c.extra, (x) => cash(x.t.extra)) + row(c.survives, (x) => t.of(x.s.filter((y) => y.broke < 0).length, x.s.length)) + "</tbody>";
}
function results() { drawPlans(); drawTabs(); drawAnswers(); }
function everything() {
  const t = T(); document.documentElement.lang = lang;
  for (const e of document.querySelectorAll("[data-t]")) e.textContent = t[e.dataset.t];
  $("#lang").textContent = t.other; $("#cur").value = cur; results(); drawForm();
}
$("#form").addEventListener("submit", (e) => e.preventDefault());
$("#form").addEventListener("input", (e) => { plans[at] = clean({ ...plans[at], [e.target.name]: e.target.value }); save(); results(); });
$("#form").addEventListener("change", (e) => { if (e.target.name !== "name") e.target.value = plans[at][e.target.name]; });
$("#tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { at = +b.dataset.i; results(); drawForm(); $(`#tabs [data-i="${at}"]`).focus(); } });
$("#plans").addEventListener("click", (e) => { const b = e.target.closest(".m"); if (!b) return; const i = +b.dataset.i, m = +b.dataset.m; open = open?.i === i && open.m === m ? null : { i, m }; if (at !== i) { at = i; drawTabs(); drawForm(); drawAnswers(); } drawPlans(); $(`.m[data-i="${i}"][data-m="${m}"]`).focus(); });
$("#cur").addEventListener("input", (e) => { cur = e.target.value; save(); results(); });
$("#lang").addEventListener("click", () => { const old = T().samples; lang = lang === "en" ? "es" : "en"; plans.forEach((p, i) => { if (p.name === old[i]) p.name = T().samples[i]; }); save(); everything(); });
$("#reset").addEventListener("click", () => { plans = sample(T()); open = null; history.replaceState(null, "", location.pathname); everything(); });
$("#copy").addEventListener("click", async () => { save(); try { await navigator.clipboard.writeText(location.href); $("#said").textContent = T().copied; } catch { $("#said").textContent = T().noCopy; } });
addEventListener("hashchange", () => { load(); everything(); });
load(); everything();
