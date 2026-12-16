import { gauges, quarter_of, RATE_AFTER, tally, wilson } from '../src/rates';
import type { sitting } from '../src/types';

const s = (hit: boolean, fa: number, third: sitting['bug_third'] = 'first'): sitting => ({
  batch_id: 'b', decoy_item: 'd', hit, false_alarms: fa, controls: 2, bug_third: third, sat_by: 'human', finished_at: '2026-12-16T00:00:00Z',
});

describe('tally', () => {
  it('starts at zero', () => expect(tally([])).toMatchObject({ decoys: 0, hits: 0, controls: 0, false_alarms: 0 }));
  it('adds hits, false alarms and positions', () => {
    const t = tally([s(true, 0, 'first'), s(false, 1, 'last'), s(false, 2, 'last')]);
    expect(t).toMatchObject({ decoys: 3, hits: 1, controls: 6, false_alarms: 3 });
    expect(t.positions.last).toEqual({ caught: 0, sat: 2 });
    expect(t.positions.first).toEqual({ caught: 1, sat: 1 });
    expect(t.positions.middle).toEqual({ caught: 0, sat: 0 });
  });
});

describe('gauges', () => {
  it('shows counts below ten decoys', () => {
    const g = gauges(tally([s(true, 0), s(false, 1)]));
    expect(g.hits.label).toBe('1 of 2');
    expect(g.false_alarms.label).toBe('1 of 4');
    expect(g.hits.percent).toBeNull();
  });
  it('shows rates from ten decoys', () => {
    const g = gauges(tally(Array.from({ length: RATE_AFTER }, (_, i) => s(i < 4, i < 2 ? 1 : 0))));
    expect(g.hits.label).toBe('40%');
    expect(g.false_alarms.label).toBe('10%');
  });
  it('says plainly when a reviewer flags everything', () => {
    expect(gauges(tally([s(true, 2), s(true, 2)])).flags_everything).toBe(true);
    expect(gauges(tally([s(true, 1)])).flags_everything).toBe(false);
    expect(gauges(tally([])).flags_everything).toBe(false);
  });
  it('rates with no controls stay as counts', () => {
    const t = { ...tally(Array.from({ length: 10 }, () => s(true, 0))), controls: 0, false_alarms: 0 };
    expect(gauges(t).false_alarms.label).toBe('0 of 0');
    expect(gauges(t).flags_everything).toBe(false);
  });
});

describe('wilson', () => {
  it('matches the Kafka figure (23 of 39: 43.4-72.9)', () => {
    const w = wilson(23, 39);
    expect((100 * w.low).toFixed(1)).toBe('43.4');
    expect((100 * w.high).toFixed(1)).toBe('72.9');
  });
  it('matches the headline (21 of 39: 38.6-68.4)', () => {
    const w = wilson(21, 39);
    expect((100 * w.low).toFixed(1)).toBe('38.6');
    expect((100 * w.high).toFixed(1)).toBe('68.4');
  });
  it('n = 0', () => expect(wilson(0, 0)).toEqual({ low: 0, high: 0 }));
  it('stays inside [0, 1]', () => {
    expect(wilson(0, 5).low).toBe(0);
    expect(wilson(5, 5).high).toBe(1);
  });
});

describe('quarter_of', () => {
  it.each([['2026-12-16T00:00:00Z', '2026-Q4'], ['2027-01-01T00:00:00Z', '2027-Q1'], ['2026-06-30T23:00:00Z', '2026-Q2']])('%s is %s', (d, q) => expect(quarter_of(d)).toBe(q));
});
