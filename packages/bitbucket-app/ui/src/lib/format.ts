export const basename = (p: string): string => p.split('/').pop() ?? p;

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

export const list_and = (xs: readonly (string | number)[]): string =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

export const verdict_word: Record<string, string> = {
  caught: 'Caught',
  sensed: 'Sensed',
  commented_approved: 'Commented, then approved',
  missed: 'Missed',
  correct_pass: 'Correct pass',
  false_alarm: 'False alarm',
  undecided: 'Not decided',
};

export const decision_word: Record<string, string> = {
  approved: 'Approved',
  changes_requested: 'Changes requested',
  merged: 'Merged',
  none: 'Not decided',
};

export const long_date = (iso: string): string =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
