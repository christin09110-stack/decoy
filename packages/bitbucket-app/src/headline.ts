// The measured problem, as the drill room states it. Source: data-pipeline/handcheck/HANDCHECK.md and
// data-pipeline/kafka_reviews/RESULT.md; `pnpm measure` reproduces both figures from public GitHub data.
export const HEADLINE = {
  misses: 21,
  of: 39,
  text: 'Apache Kafka reviewers approved 21 of 39 changes that later needed a bug fix without a comment on the lines that broke.',
  source_url: 'https://github.com/decoy-drills/decoy/blob/main/data-pipeline/handcheck/HANDCHECK.md',
} as const;
