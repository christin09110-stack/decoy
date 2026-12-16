// A small unified-diff reader: enough to redraw a drill's diff at the reveal and to hand it to an agent.

export type diff_row =
  | { readonly kind: 'hunk'; readonly header: string }
  | { readonly kind: 'context' | 'add' | 'del'; readonly old_no: number | null; readonly new_no: number | null; readonly text: string };

export type parsed_file = { readonly path: string; readonly rows: readonly diff_row[] };

const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$/;

const path_of = (line: string): string | null => {
  const m = /^\+\+\+ b\/(.+)$/.exec(line) ?? /^--- a\/(.+)$/.exec(line);
  return m ? (m[1] as string) : null;
};

type acc = { files: parsed_file[]; path: string | null; rows: diff_row[]; old_no: number; new_no: number };

const flush = (a: acc): parsed_file[] => (a.path === null ? a.files : [...a.files, { path: a.path, rows: a.rows }]);

export const parse_diff = (text: string): parsed_file[] => {
  const lines = text.split('\n');
  const end = lines.reduce<acc>(
    (a, line) => {
      if (line.startsWith('diff --git ')) return { files: flush(a), path: null, rows: [], old_no: 0, new_no: 0 };
      if (line.startsWith('--- ')) return { ...a, path: a.path ?? path_of(line) };
      if (line.startsWith('+++ ')) return { ...a, path: path_of(line) ?? a.path };
      const h = HUNK.exec(line);
      if (h) return { ...a, rows: [...a.rows, { kind: 'hunk', header: line }], old_no: Number(h[1]), new_no: Number(h[2]) };
      if (a.rows.length === 0) return a; // file header lines (index, mode, ...)
      if (line.startsWith('+')) return { ...a, rows: [...a.rows, { kind: 'add', old_no: null, new_no: a.new_no, text: line.slice(1) }], new_no: a.new_no + 1 };
      if (line.startsWith('-')) return { ...a, rows: [...a.rows, { kind: 'del', old_no: a.old_no, new_no: null, text: line.slice(1) }], old_no: a.old_no + 1 };
      if (line.startsWith(' ')) {
        return { ...a, rows: [...a.rows, { kind: 'context', old_no: a.old_no, new_no: a.new_no, text: line.slice(1) }], old_no: a.old_no + 1, new_no: a.new_no + 1 };
      }
      return a; // "\ No newline at end of file", trailing blank
    },
    { files: [], path: null, rows: [], old_no: 0, new_no: 0 },
  );
  return flush(end);
};

/** New-side line numbers a diff adds, per path. */
export const added_lines = (files: readonly parsed_file[]): Record<string, number[]> =>
  Object.fromEntries(files.map((f) => [f.path, f.rows.flatMap((r) => (r.kind === 'add' && r.new_no !== null ? [r.new_no] : []))]));

/** Old-side line numbers a diff removes or changes, per path (for the fix: which lines of B it rewrote). */
export const removed_lines = (files: readonly parsed_file[]): Record<string, number[]> =>
  Object.fromEntries(files.map((f) => [f.path, f.rows.flatMap((r) => (r.kind === 'del' && r.old_no !== null ? [r.old_no] : []))]));

/** A plain unified diff string for one file, with line numbers written in, for agents that read text. */
export const numbered = (file: parsed_file): string =>
  [
    `file: ${file.path}`,
    ...file.rows.map((r) =>
      r.kind === 'hunk' ? r.header : `${r.kind === 'add' ? '+' : r.kind === 'del' ? '-' : ' '} ${String(r.new_no ?? '').padStart(5)} | ${r.text}`,
    ),
  ].join('\n');

/** Only the hunks that hold a later-fixed line, so a reveal opens on the bug and not on import changes. */
export const lit_hunks = (files: readonly parsed_file[], broken: readonly { path: string; line: number }[]): parsed_file[] =>
  files.flatMap((f) => {
    const lines = broken.filter((b) => b.path === f.path).map((b) => b.line);
    if (lines.length === 0) return [];
    const hunks: diff_row[][] = [];
    for (const r of f.rows) {
      if (r.kind === 'hunk') hunks.push([r]);
      else hunks[hunks.length - 1]?.push(r);
    }
    const keep = hunks.filter((h) => h.some((r) => r.kind === 'add' && r.new_no !== null && lines.includes(r.new_no)));
    return keep.length ? [{ path: f.path, rows: keep.flat() }] : [];
  });
