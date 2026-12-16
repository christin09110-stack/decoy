import { agent_tray, parse_agent_comments, parse_agent_decision } from '../src/agent';
import { item_by_id, KAFKA_HISTORY, slipped_text } from '../src/library';

describe('agent_tray', () => {
  it('writes new-side numbers into the diff and lists every file', () => {
    const d = item_by_id('d16048');
    const t = agent_tray('B', d);
    expect(t.files).toEqual(d.files.map((f) => f.path));
    expect(t.diff).toContain('file: clients/src/main/java/org/apache/kafka/common/utils/Utils.java');
    expect(t.diff).toMatch(/\+ +97 \| .*HOST_PORT_PATTERN/);
    expect(JSON.stringify(t)).not.toMatch(/KAFKA-\d+/);
  });
});

describe('parse_agent_comments', () => {
  it('reads JSON', () => expect(parse_agent_comments('[{"path":"a.java","line":12},{"path":"b","line":"3"}]')).toEqual({ comments: [{ path: 'a.java', line: 12, side: 'new' }, { path: 'b', line: 3, side: 'new' }], dropped: 0 }));
  it('reads path:line lists', () => expect(parse_agent_comments('a.java:12, x/y.scala:7\nz:1').comments).toHaveLength(3));
  it('drops junk and says how much', () => expect(parse_agent_comments('a.java:12, nonsense, b:0').dropped).toBe(2));
  it('bad JSON is one drop', () => expect(parse_agent_comments('[oops')).toEqual({ comments: [], dropped: 1 }));
  it('JSON with bad entries', () => expect(parse_agent_comments('[{"path":3,"line":1}, null]').dropped).toBe(2));
  it('empty', () => expect(parse_agent_comments(undefined)).toEqual({ comments: [], dropped: 0 }));
});

describe('parse_agent_decision', () => {
  it.each([['approve', 'approved'], ['Approved', 'approved'], ['request changes', 'changes_requested'], ['request-changes', 'changes_requested'], ['changes_requested', 'changes_requested'], ['reject', 'changes_requested'], ['maybe', 'none'], [undefined, 'none']])('%s → %s', (i, o) => expect(parse_agent_decision(i)).toBe(o));
});

describe('Kafka history', () => {
  it('is the 39 approved primary-set changes, 21 without a comment on the lines that broke', () => {
    expect(KAFKA_HISTORY).toHaveLength(39);
    expect(KAFKA_HISTORY.filter((r) => !r.comment_near_lines)).toHaveLength(21);
  });
  it('field text', () => {
    const miss = KAFKA_HISTORY.find((r) => !r.comment_near_lines)!;
    expect(slipped_text(miss)).toMatch(/^Missed: PR #\d+, \d+ approvals?, no comment on the \d+ lines? that broke$/);
    const hit = KAFKA_HISTORY.find((r) => r.comment_near_lines)!;
    expect(slipped_text(hit)).toMatch(/^Commented, shipped anyway/);
    expect(slipped_text({ ...miss, approvals: 1, lines_that_broke: 1 })).toContain('1 approval, no comment on the 1 line that');
    expect(slipped_text({ ...hit, approvals: 1, lines_that_broke: 1 })).toContain('1 approval, a review comment within 3 lines of the 1 line that');
  });
});
