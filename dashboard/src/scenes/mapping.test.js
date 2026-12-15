import { describe, it, expect } from 'vitest';
import { calculate } from '../data/model.js';
import { sceneParams, flightPosition, projection, flightSignal, signalWords, beacon } from './mapping.js';
describe('scene mapping', () => {
  it('maps the safe and borderline endpoints', () => {
    expect(sceneParams({state:'safe',pct:.75,threshold:.75}).shipDistance).toBe(8);
    expect(sceneParams({state:'safe',pct:1,threshold:.75}).shipDistance).toBe(12);
    expect(sceneParams({state:'borderline',skips:0}).shipDistance).toBe(5);
    expect(sceneParams({state:'borderline',skips:2}).shipDistance).toBe(7);
  });
  it('moves outward on each additional attendance credit through 420/420', () => {
    const record = {held:420, semesterTotal:430, threshold:75, medical:0, cocurricular:0};
    const path = Array.from({length:21}, (_,i) => {
      const metric = calculate({...record, attended:400+i});
      return projection(flightPosition(sceneParams(metric).shipDistance));
    });
    for (let i=1; i<path.length; i++) {
      expect(path[i].separation).toBeGreaterThan(path[i-1].separation);
      expect(path[i].radius).toBeLessThan(path[i-1].radius);
    }
    expect(path.at(-1).separation-path[0].separation).toBeGreaterThan(.07);
  });

  it('uses the chosen requirement and gives identical rates identical safe orbits', () => {
    const record = {held:420, attended:400, semesterTotal:430, threshold:75, medical:0, cocurricular:0};
    const distance = overrides => sceneParams(calculate({...record,...overrides})).shipDistance;
    expect(distance({held:210, attended:200})).toBeCloseTo(distance({}));
    expect(distance({threshold:90})).toBeLessThan(distance({}));
    expect(distance({medical:1})).toBeGreaterThan(distance({}));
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

describe('final flight signal and movement', () => {
  const data = {held:158, attended:75, medical:0, cocurricular:0, semesterTotal:430, threshold:75};
  it('reserves the lost signal for a strict shortfall, including at the exact limit', () => {
    const limit = {...data, semesterTotal:432};
    const lastChance = calculate(limit,25);
    expect(lastChance.needed).toBe(lastChance.remaining);
    expect(signalWords[flightSignal(lastChance)]).toBe('RECOVERY POSSIBLE');
    expect(signalWords[flightSignal(calculate(limit,26))]).toBe('PAST THE HORIZON');
    expect(flightSignal(calculate({...data, attended:120}))).toBe('borderline');
    expect(flightSignal(calculate({...data, attended:121}))).toBe('safe');
    expect(flightSignal({...lastChance,remaining:null})).toBe('cooked');
  });
  it('moves visibly on either side of Now even when the verdict stays the same', () => {
    for (const d of [12,6,3.5,1.2]) {
      const at = n => projection(flightPosition(d,n)).separation;
      const minimum = d < 2.5 ? .03 : .065;
      expect(at(-30)-at(0)).toBeGreaterThan(minimum);
      expect(at(0)-at(30)).toBeGreaterThan(minimum);
    }
  });
});
