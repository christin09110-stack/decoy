import { change_link, commit_link, fix_link, issue_link, KAFKA_SOURCE, pr_link, source_of, view_of_source } from '../src/source';
import { DRILL_SET, item_by_id, LIBRARY_SOURCE, SOURCE_VIEW } from '../src/library';
import type { library_source } from '../src/types';

const team: library_source = source_of({ library: { kind: 'team', name: 'demo-service', sandbox_repo: 'demo-service-drills', issue_url: 'https://jira.example.com/browse/{key}', pr_url: null, commit_url: 'https://git.example.com/c/{sha}' } });

describe('library source', () => {
  it('Kafka is the default: the shipped drill set has no library block', () => {
    expect(DRILL_SET.library).toBeUndefined();
    expect(LIBRARY_SOURCE).toBe(KAFKA_SOURCE);
    expect(SOURCE_VIEW).toEqual({ kafka: true, name: 'Apache Kafka', sandbox: 'kafka-sandbox' });
  });

  it('Kafka links are the ones the apps always used', () => {
    const d = item_by_id(DRILL_SET.batches[0]!.decoy);
    expect(issue_link(KAFKA_SOURCE, d.key)).toBe(`https://issues.apache.org/jira/browse/${d.key}`);
    expect(change_link(KAFKA_SOURCE, d)).toBe(`https://github.com/apache/kafka/pull/${d.pr}`);
    expect(fix_link(KAFKA_SOURCE, { pr: 15000, sha: 'abc' })).toBe('https://github.com/apache/kafka/pull/15000');
    expect(fix_link(KAFKA_SOURCE, { pr: null, sha: 'abc' })).toBe('https://github.com/apache/kafka/commit/abc');
  });

  it('a team library names itself and fills only the templates it has', () => {
    expect(team).toMatchObject({ kind: 'team', name: 'demo-service', sandbox_repo: 'demo-service-drills' });
    expect(issue_link(team, 'DEMO-7')).toBe('https://jira.example.com/browse/DEMO-7');
    expect(issue_link(team, undefined)).toBeNull();
    expect(pr_link(team, 12)).toBeNull();
    expect(change_link(team, { pr: 0, sha: 'abc123' })).toBe('https://git.example.com/c/abc123');
    expect(fix_link(team, { pr: 3, sha: 'f00' })).toBe('https://git.example.com/c/f00');
    expect(view_of_source(team)).toEqual({ kafka: false, name: 'demo-service', sandbox: 'demo-service-drills' });
  });

  it('missing fields fall back to no links and a generic sandbox name', () => {
    const bare = source_of({ library: { kind: 'team', name: 'x' } });
    expect(bare).toEqual({ kind: 'team', name: 'x', sandbox_repo: 'team-drills', issue_url: null, pr_url: null, commit_url: null });
    expect(commit_link(bare, 'abc')).toBeNull();
    expect(pr_link(KAFKA_SOURCE, 0)).toBeNull();
  });

  it('link values are URL-encoded', () => {
    expect(issue_link(team, 'A B/1')).toBe('https://jira.example.com/browse/A%20B%2F1');
  });
});
