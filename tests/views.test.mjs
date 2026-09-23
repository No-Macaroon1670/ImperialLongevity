import test from 'node:test';
import assert from 'node:assert/strict';
import {installDOM, Node, findAll} from './helpers/dom.mjs';
import {EMPERORS} from '../js/data.js';
import {renderCIF, renderKM} from '../js/views-survival.js';
import {renderBox} from '../js/views-compare.js';

installDOM();
const list = EMPERORS.filter(e => !e.nominal);

test('CIF renders unknown cause in both facets, table and legend', () => {
  const host = new Node('div');
  renderCIF(host,list,{cifScale:'reign'});
  assert.equal(findAll(host,n => n.tag === 'path' && n.attrs['stroke-dasharray'] === '5 3').length,2);
  assert.equal(findAll(host,n => n.tag === 'td' && n.textContent === '死因不明').length,2);
  assert.equal(findAll(host,n => n.tag === 'td' && n.textContent === '42.8%').length,1);
  assert.match(host.textContent,/三条曲线/);
  assert.doesNotMatch(host.textContent,/两条曲线.*相加/);
  assert.equal(findAll(host,n => n.className === 'legend-item').length,3);
});

test('KM refuses the unsupported founders comparison on the common age window', () => {
  const host = new Node('div');
  renderKM(host,list.filter(e => e.founder),{kmScale:'age',kmFromAge:15});
  assert.match(host.textContent,/共同区间 15–70 岁.*暂不比较/);
  assert.doesNotMatch(host.textContent,/大一统王朝 31\.7/);
});

test('KM labels first-reign censoring and supports ordinary common-window RMST', () => {
  const host = new Node('div');
  renderKM(host,list,{kmScale:'reign',kmCensorAbd:true});
  assert.match(host.textContent,/首次在位分析/);
  assert.match(host.textContent,/共同区间 0–30 年，条件于起点存活/);
});

test('KM continuous mode keeps post-abdication follow-up wording', () => {
  const host = new Node('div');
  renderKM(host,list,{kmScale:'reign',kmCensorAbd:false});
  assert.match(host.textContent,/退位后继续随访至死亡/);
  assert.doesNotMatch(host.textContent,/首次在位分析/);
});

test('A singleton box-plot group does not dereference a null Welch fit', () => {
  const host = new Node('div');
  renderBox(host,[
    {unified:1,lifespan:40}, {unified:0,lifespan:30}, {unified:0,lifespan:50},
  ],{boxGroup:'unified',boxMetric:'lifespan'});
  assert.match(host.textContent,/Welch 检验无法估计/);
});

test('Two constant box-plot groups report unavailable Welch inference', () => {
  const host = new Node('div');
  renderBox(host,[
    {unified:1,lifespan:40}, {unified:1,lifespan:40},
    {unified:0,lifespan:30}, {unified:0,lifespan:30},
  ],{boxGroup:'unified',boxMetric:'lifespan'});
  assert.match(host.textContent,/标准误须大于零/);
});

test('Empty KM and CIF selections have explicit empty states', () => {
  const km = new Node('div'), cif = new Node('div');
  renderKM(km,[],{});
  renderCIF(cif,[],{});
  assert.match(km.textContent,/样本不足/);
  assert.match(cif.textContent,/样本不足/);
});
