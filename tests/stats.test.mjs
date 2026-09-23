import test from 'node:test';
import assert from 'node:assert/strict';
import {
  welch, studentTCritical, tTestP, kaplanMeier, rmst, cumulativeIncidence,
} from '../js/stats.js';
import { EMPERORS, survivalInput } from '../js/data.js';

const close = (actual, expected, tol = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < tol, `${actual} != ${expected}`);
const row = (entry, exit, event = 1) => ({entry, exit, event});

// Reference critical values independently checked with scipy.stats.t.ppf(.975, df).
for (const [df, expected] of [[1,12.706204736432095], [4,2.7764451051977934],
  [10,2.2281388519649385], [1000,1.9623390808264074]]) {
  test(`Student-t 95% critical value, df=${df}`, () => {
    const critical = studentTCritical(df);
    close(critical, expected);
    close(tTestP(critical, df), .05);
  });
}

test('Welch CI and two-sided p agree for a small non-significant difference', () => {
  const w = welch([1,2,3], [3,4,5]);
  close(w.df, 4);
  close(w.p, .07048399691021993);
  close(w.ci[0], -4.266957935527519);
  close(w.ci[1], .2669579355275191);
  assert.ok(w.p > .05 && w.ci[0] < 0 && w.ci[1] > 0);
});

test('Welch CI and p agree for a significant difference', () => {
  const w = welch([1,2,3], [4,5,6]);
  assert.ok(w.p < .05 && w.ci[1] < 0);
});

test('Welch rejects empty, singleton and two constant samples', () => {
  for (const [a,b] of [[[],[1,2]], [[1],[2,3]], [[1,1],[2,2]], [[1,1],[1,1]]]) {
    assert.equal(welch(a,b), null);
  }
});

test('Welch permits one constant group and excludes missing/non-numeric values', () => {
  const a = [1,1,1], b = [2,3,4];
  const w = welch(a,b);
  assert.ok(Number.isFinite(w.p) && w.df > 0);
  assert.deepEqual(welch([...a, null, undefined, NaN, Infinity, ''], b), w);
});

test('t probabilities handle invalid degrees of freedom and infinite statistics', () => {
  assert.ok(Number.isNaN(tTestP(1,0)));
  assert.ok(Number.isNaN(studentTCritical(-1)));
  assert.equal(tTestP(Infinity,4),0);
  assert.equal(tTestP(-Infinity,4),0);
});

test('KM handles event/censor ties with the pre-event risk set', () => {
  const km = kaplanMeier([row(0,1),row(0,1,0),row(0,2)]);
  close(km.at(1), 2/3);
  close(km.at(2),0);
});

test('RMST integrates a supported common interval', () => {
  const km = kaplanMeier([row(0,1),row(0,2),row(0,3)]);
  close(rmst(km,3,{from:0}),2);
});

test('RMST conditions on survival at a later requested start', () => {
  const km = kaplanMeier([row(0,1),row(0,2),row(0,3)]);
  close(rmst(km,3,{from:1}),1.5);
});

test('RMST rejects a requested start before first entry', () => {
  const km = kaplanMeier([row(40,60),row(45,65),row(50,68)]);
  assert.equal(rmst(km,65,{from:15}),null);
  assert.ok(Number.isFinite(rmst(km,65,{from:40})));
});

test('RMST retains censoring support but never extrapolates beyond it', () => {
  const km = kaplanMeier([row(0,10,0)]);
  close(rmst(km,10,{from:0}),10);
  assert.equal(rmst(km,30,{from:0}),null);
});

test('RMST rejects a gap in the risk-set support', () => {
  const km = kaplanMeier([row(0,5,0),row(10,20)]);
  assert.deepEqual(km.support, [[0,5],[10,20]]);
  assert.equal(rmst(km,15,{from:0}),null);
});

test('RMST handles empty, reversed, zero-width and non-finite windows', () => {
  assert.equal(rmst(kaplanMeier([]),30),null);
  const km = kaplanMeier([row(0,10)]);
  for (const tau of [0,-1,NaN,Infinity]) assert.equal(rmst(km,tau,{from:0}),null);
});

test('Actual founder groups cannot be compared over unsupported ages 15–70', () => {
  const groups = [1,0].map(u => survivalInput(EMPERORS.filter(e =>
    !e.nominal && e.founder && e.unified === u), {scale:'age',fromAge:15}).rows);
  const kms = groups.map(rows => kaplanMeier(rows));
  assert.ok(kms[0].points[0].t > 29);
  assert.equal(rmst(kms[0],70,{from:15}),null);
  assert.equal(kms[1].points[0].t,15);
});

for (const name of ['李显','李旦','朱祁镇']) {
  test(`${name}: first removal censors the first reign, not a later restoration`, () => {
    const e = EMPERORS.find(e => e.name === name);
    const input = survivalInput([e],{scale:'reign',censorAtAbd:true});
    assert.equal(input.rows.length,1);
    assert.equal(input.rows[0].event,0);
    close(input.rows[0].exit,e.reigns[0].e.t - e.reigns[0].s.t);
  });
  test(`${name}: continuous post-accession survival is unchanged`, () => {
    const e = EMPERORS.find(e => e.name === name);
    const [r] = survivalInput([e],{scale:'reign',censorAtAbd:false}).rows;
    close(r.exit,e.death.t - e.reigns[0].s.t);
    assert.equal(r.event,1);
  });
}

test('Single-reign death and missing-death censoring remain distinct', () => {
  const start = {t:100};
  const base = {reigns:[{s:start,e:null}],abd:null};
  const deaths = survivalInput([{...base,death:{t:110},censor:null}],
    {scale:'reign',censorAtAbd:true}).rows;
  assert.equal(deaths[0].event,1);
  close(deaths[0].exit,10);
  const lost = survivalInput([{...base,death:null,censor:{t:108}}],
    {scale:'reign',censorAtAbd:true}).rows;
  assert.equal(lost[0].event,0);
  close(lost[0].exit,8);
});

test('Unknown-cause CIF completes total mortality at every event time', () => {
  const rows = [
    {...row(0,1),cause:'violent'}, {...row(0,2),cause:'unknown'},
    {...row(0,3),cause:'natural'}, {...row(0,4,0),cause:'unknown'},
  ];
  const causes = ['violent','natural','unknown'];
  const cif = cumulativeIncidence(rows,causes), km = kaplanMeier(rows);
  for (let i = 1; i < cif.violent.length; i++) {
    close(causes.reduce((sum,c) => sum+cif[c][i].F,0),1-km.at(cif.violent[i].t));
  }
  close(cif.unknown.at(-1).F,.25);
});

test('Historical divided-period CIF retains the substantial unknown-cause share', () => {
  const rows = survivalInput(EMPERORS.filter(e => !e.nominal && e.unified === 0),
    {scale:'reign',censorAtAbd:false}).rows.map(r => ({
      ...r,cause:r.e.violent === null ? 'unknown' : r.e.violent ? 'violent' : 'natural',
    }));
  const cif = cumulativeIncidence(rows,['violent','natural','unknown']);
  assert.ok(cif.unknown.at(-1).F > .4);
  close(Object.values(cif).reduce((sum,pts) => sum+pts.at(-1).F,0),1);
});
