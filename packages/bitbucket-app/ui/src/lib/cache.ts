// Last known answers, kept in the browser so a returning visit paints at once while the backend wakes up. Only what
// the person already saw is kept here; nothing else, and nothing that isn't theirs.
export const remember = <t>(key: string, value: t): void => {
  try {
    localStorage.setItem(`decoy:${key}`, JSON.stringify(value));
  } catch {
    /* storage may be blocked in the frame; then there's simply no cache */
  }
};

export const recall = <t>(key: string): t | null => {
  try {
    const raw = localStorage.getItem(`decoy:${key}`);
    return raw ? (JSON.parse(raw) as t) : null;
  } catch {
    return null;
  }
};
