// The default (Kafka) build words everything exactly as before the team-library option existed.
import { LIBRARY_SOURCE } from '@decoy/core';
import { DRILL_REPO, sandbox_description, sandbox_files } from '../src/drill';
import { HEADLINE } from '../src/headline';

describe('the Kafka build is unchanged', () => {
  it('sandbox repository, README, NOTICE and description', () => {
    expect(DRILL_REPO).toBe('kafka-sandbox');
    const f = sandbox_files(LIBRARY_SOURCE);
    expect(f['README.md']).toContain('Files from the Apache Kafka project (https://github.com/apache/kafka)');
    expect(f.NOTICE).toContain('Copyright 2025 The Apache Software Foundation.');
    expect(sandbox_description(LIBRARY_SOURCE)).toBe('Apache Kafka files for review practice.');
  });
  it('the room is told the drills are Kafka changes', () => {
    expect(HEADLINE.source).toEqual({ kafka: true, name: 'Apache Kafka', sandbox: 'kafka-sandbox' });
  });
});
