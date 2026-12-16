// What the drill room leads with. Both figures are reproducible: the 21 of 39 by `pnpm measure`
// (data-pipeline/handcheck/HANDCHECK.md); the 11-decoy baseline from the library (packages/core library tests).
import { DRILL_SET, kafka_baseline } from '@decoy/core';

const base = kafka_baseline(DRILL_SET.items);

export const HEADLINE = {
  misses: 21,
  of: 39,
  decoys: base.decoys,
  near: base.near,
  about: base.about,
  text: 'Apache Kafka reviewers approved 21 of 39 changes that later needed a bug fix without a comment on the lines that broke.',
} as const;
