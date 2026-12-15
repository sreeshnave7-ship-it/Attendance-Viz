import { describe, it, expect } from 'vitest';
import { sceneParams, flightPosition, projection } from './mapping.js';
describe('scene mapping', () => {
  it('maps the safe and borderline endpoints', () => {
    expect(sceneParams({state:'safe',skips:3}).shipDistance).toBe(8);
    expect(sceneParams({state:'safe',skips:23}).shipDistance).toBe(12);
    expect(sceneParams({state:'borderline',skips:0}).shipDistance).toBe(5);
    expect(sceneParams({state:'borderline',skips:2}).shipDistance).toBe(7);
  });
  it('moves inward as recovery uses remaining classes', () => {
    expect(sceneParams({state:'cooked',mustAttend:0,remaining:100}).shipDistance).toBe(4.5);
    expect(sceneParams({state:'danger',needed:100,remaining:100}).shipDistance).toBe(2.5);
    expect(sceneParams({state:'cooked',remaining:null}).shipDistance).toBe(3.5);
  });
  it('handles impossible recovery and time dilation', () => {
    expect(sceneParams({state:'doomed',needed:100,remaining:0}).shipDistance).toBe(1.2);
    expect(sceneParams({state:'doomed',needed:100,remaining:50}).timeScale).toBe(.35);
  });
  it('accepts the nested contract model without mutation', () => {
    const model = {overall:{state:'cooked',mustAttend:50,remaining:100}};
    expect(sceneParams(model).shipDistance).toBe(3.5);
    expect(model.overall.mustAttend).toBe(50);
  });
});

import { beacon } from './mapping.js';
describe('beacon timing', () => {
  it('provides steady light with reduced motion', () => { for (const s of ['safe','borderline','cooked','doomed']) expect(beacon(1.37,s,true)).toBe(1); });
  it('uses two separated amber flashes', () => { expect(beacon(.05,'borderline')).toBe(1); expect(beacon(.22,'borderline')).toBeLessThan(.2); expect(beacon(.38,'borderline')).toBe(1); });
  it('sends SOS with a long dark gap', () => { expect(beacon(.05,'doomed')).toBe(1); expect(beacon(1.5,'doomed')).toBe(1); expect(beacon(5.5,'doomed')).toBeLessThan(.1); expect(beacon(8.69,'doomed')).toBe(1); });
  it('limits rising edges to at most three in a second', () => { for (const s of ['safe','borderline','cooked','doomed']) { let edges=[]; for(let i=1;i<10000;i++){let t=i/1000;if(beacon(t,s)>.8 && beacon(t-.001,s)<=.8)edges.push(t);} for(let i=0;i<edges.length;i++) expect(edges.filter(x=>x>=edges[i]&&x<edges[i]+1).length).toBeLessThanOrEqual(3); } });
});

describe('flight projection', () => {
  it('closes the gap monotonically from the safest orbit to the deepest fall', () => {
    let last = Infinity;
    for (const d of [12, 10, 8, 7, 6, 5, 4.5, 3.5, 2.5, 2, 1.6, 1.2]) {
      const frame = projection(flightPosition(d));
      const gap = frame.separation - frame.radius;
      expect(gap).toBeLessThan(last);
      last = gap;
    }
  });
  it('keeps the bow clear until recovery is impossible, even at slider extremes', () => {
    for (const n of [-430,-30,0,30,430]) {
      const outer = projection(flightPosition(2.5,n));
      expect(outer.separation - 2 * outer.shipScale).toBeGreaterThan(outer.radius);
      const inner = projection(flightPosition(2,n));
      expect(inner.separation + 1.5 * inner.shipScale).toBeLessThan(inner.radius);
    }
  });
  it('responds to the ruler without needing a change of signal', () => {
    for (const d of [12,6,3.5,1.2]) {
      const separation = n => projection(flightPosition(d,n)).separation;
      expect(separation(-30)).toBeGreaterThan(separation(0));
      expect(separation(0)).toBeGreaterThan(separation(30));
    }
  });
});
