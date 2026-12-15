import { describe, it, expect } from 'vitest';
import { calculate, validate } from './model.js';
const base = { held: 158, attended: 57, cocurricular: 12, medical: 6, semesterTotal: 430, threshold: 75 };
describe('attendance calculations', () => {
  it('calculates credited attendance and recovery', () => { const m = calculate(base); expect(m.attended).toBe(75); expect(m.needed).toBe(174); expect(m.remaining).toBe(272); expect(m.state).toBe('danger'); });
  it('detects impossible and exactly possible recovery', () => { expect(calculate({...base, semesterTotal:331}).state).toBe('doomed'); expect(calculate({...base, semesterTotal:332}).state).toBe('danger'); });
  it('simulates without changing the baseline', () => { expect(calculate(base,-10).attended).toBe(85); expect(calculate(base,10).attended).toBe(75); expect(base.held).toBe(158); });
  it('handles empty and safe states', () => { expect(calculate({...base, held:0, attended:0, cocurricular:0, medical:0}).state).toBe('empty'); expect(calculate({...base, held:100, attended:90, cocurricular:0, medical:0}).state).toBe('safe'); });
  it('rejects invalid inputs', () => { expect(validate({...base, attended:200}).attended).toBeTruthy(); expect(validate({...base, threshold:100}).threshold).toBeTruthy(); expect(validate(base)).toEqual({}); });
});
