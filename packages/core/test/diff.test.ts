import { added_lines, lit_hunks, numbered, parse_diff, removed_lines } from '../src/diff';
import { DRILL_SET } from '../src/library';

const sample = [
  'diff --git a/x/A.java b/x/A.java',
  'index 1..2 100644',
  '--- a/x/A.java',
  '+++ b/x/A.java',
  '@@ -10,4 +10,5 @@ class A {',
  ' keep',
  '-old',
  '+new1',
  '+new2',
  ' tail',
  '\\ No newline at end of file',
  'diff --git a/x/B.java b/x/B.java',
  'new file mode 100644',
  '--- /dev/null',
  '+++ b/x/B.java',
  '@@ -0,0 +1,2 @@',
  '+one',
  '+two',
  'diff --git a/x/C.java b/x/C.java',
  'deleted file mode 100644',
  '--- a/x/C.java',
  '+++ /dev/null',
  '@@ -1 +0,0 @@',
  '-gone',
  '',
].join('\n');

describe('parse_diff', () => {
  const files = parse_diff(sample);
  it('finds each file, including added and deleted ones', () => expect(files.map((f) => f.path)).toEqual(['x/A.java', 'x/B.java', 'x/C.java']));
  it('numbers both sides', () => {
    expect(files[0]?.rows).toEqual([
      { kind: 'hunk', header: '@@ -10,4 +10,5 @@ class A {' },
      { kind: 'context', old_no: 10, new_no: 10, text: 'keep' },
      { kind: 'del', old_no: 11, new_no: null, text: 'old' },
      { kind: 'add', old_no: null, new_no: 11, text: 'new1' },
      { kind: 'add', old_no: null, new_no: 12, text: 'new2' },
      { kind: 'context', old_no: 12, new_no: 13, text: 'tail' },
    ]);
  });
  it('lists added and removed lines', () => {
    expect(added_lines(files)).toEqual({ 'x/A.java': [11, 12], 'x/B.java': [1, 2], 'x/C.java': [] });
    expect(removed_lines(files)).toEqual({ 'x/A.java': [11], 'x/B.java': [], 'x/C.java': [1] });
  });
  it('empty text', () => expect(parse_diff('')).toEqual([]));
  it('writes a numbered view for agents', () => {
    const txt = numbered(files[0]!);
    expect(txt.split('\n')[0]).toBe('file: x/A.java');
    expect(txt).toContain('+    11 | new1');
    expect(txt).toContain('-       | old');
  });
});

describe('every library diff parses and every broken line is a + line of it', () => {
  it.each(DRILL_SET.items.filter((i) => i.kind === 'decoy').map((d) => [d.item_id, d] as const))('%s', (_, d) => {
    const added = added_lines(parse_diff(d.diff));
    for (const b of d.broken ?? []) expect(added[b.path]).toContain(b.line);
  });
  it.each(DRILL_SET.items.map((d) => [d.item_id, d] as const))('%s diff lists every file', (_, d) => {
    expect(parse_diff(d.diff).map((f) => f.path).sort()).toEqual(d.files.map((f) => f.path).sort());
  });
});

describe('lit_hunks', () => {
  const files = parse_diff(sample);
  it('keeps only hunks with a broken line, in files that have one', () => {
    expect(lit_hunks(files, [{ path: 'x/B.java', line: 2 }])).toEqual([{ path: 'x/B.java', rows: files[1]!.rows }]);
  });
  it('drops files with no broken line and files whose broken line is not added', () => {
    expect(lit_hunks(files, [{ path: 'x/A.java', line: 10 }])).toEqual([]);
    expect(lit_hunks(files, [])).toEqual([]);
  });
  it('for every library decoy, opens on at least one hunk and every hunk holds a broken line', () => {
    for (const d of DRILL_SET.items.filter((i) => i.kind === 'decoy')) {
      const lit = lit_hunks(parse_diff(d.diff), d.broken ?? []);
      expect(lit.length).toBeGreaterThan(0);
      const lines = lit.flatMap((f) => f.rows.flatMap((r) => (r.kind === 'add' ? [`${f.path}:${r.new_no}`] : [])));
      for (const b of d.broken ?? []) expect(lines).toContain(`${b.path}:${b.line}`);
    }
  });
});
